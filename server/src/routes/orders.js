import { Router } from 'express';
import { Order } from '../models/Order.js';
import { Inventory } from '../models/Inventory.js';
import { Reservation } from '../models/Reservation.js';
import { StockMovement } from '../models/StockMovement.js';
import { User } from '../models/User.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Err } from '../utils/AppError.js';
import { emitOrderUpdate, emitStockUpdate } from '../config/socket.js';
import { sendOrderConfirmation, sendOrderStatusUpdate } from '../services/emailService.js';

const router = Router();
router.use(authenticate);

// POST /api/orders  — place a new order (customer checkout)
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { storeId, items, delivery, paymentMethod, cartId } = req.body;

    if (!storeId || !items?.length || !delivery?.address || !paymentMethod) {
      throw Err.badRequest('storeId, items, delivery.address, and paymentMethod are required');
    }

    // Validate each item and build pricing
    let subtotal = 0;
    const orderItems = items.map((item) => {
      const s = Number(item.price) * Number(item.qty);
      subtotal += s;
      return {
        productId: item.productId,
        name:      item.name,
        emoji:     item.emoji ?? '🛒',
        sku:       item.sku ?? '',
        price:     item.price,
        qty:       item.qty,
        subtotal:  s,
      };
    });

    const deliveryFee = subtotal >= 2000 ? 0 : 100; // free delivery over Rs 2000
    const total = subtotal + deliveryFee;

    // Atomically reserve stock for each item
    const reservationIds = [];
    const reserved = [];

    for (const item of orderItems) {
      const inv = await Inventory.findOneAndUpdate(
        {
          productId: item.productId,
          storeId,
          $expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, item.qty] },
        },
        { $inc: { reserved: item.qty } },
        { new: true },
      );

      if (!inv) {
        // Roll back already-reserved items
        for (const r of reserved) {
          await Inventory.findOneAndUpdate(
            { productId: r.productId, storeId, reserved: { $gte: r.qty } },
            { $inc: { reserved: -r.qty } },
          );
        }
        throw Err.conflict(`"${item.name}" is out of stock`, 'OUT_OF_STOCK');
      }

      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 min for checkout
      const rsv = await Reservation.create({
        cartId: cartId ?? `order-${Date.now()}`,
        productId: item.productId,
        storeId,
        quantity: item.qty,
        expiresAt,
        status: 'pending',
      });

      reservationIds.push(rsv._id);
      reserved.push({ productId: item.productId, qty: item.qty });

      emitStockUpdate(storeId, item.productId, {
        onHand: inv.onHand,
        reserved: inv.reserved,
        available: Math.max(0, inv.onHand - inv.reserved),
      });
    }

    const order = await Order.create({
      customerId:  req.user._id,
      storeId,
      items:       orderItems,
      pricing:     { subtotal, delivery: deliveryFee, discount: 0, total },
      delivery,
      payment:     { method: paymentMethod, status: paymentMethod === 'cod' ? 'pending' : 'pending' },
      status:      'pending',
      timeline:    [{ status: 'pending', note: 'Order placed' }],
      reservationIds,
    });

    await order.populate('storeId', 'name city');
    emitOrderUpdate(req.user._id.toString(), order);

    // Fire-and-forget confirmation email
    sendOrderConfirmation(order, req.user).catch(() => {});

    res.status(201).json({ success: true, data: { order } });
  }),
);

// GET /api/orders  — customer's own orders
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ customerId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate('storeId', 'name city')
        .lean(),
      Order.countDocuments({ customerId: req.user._id }),
    ]);

    res.json({ success: true, data: { orders, total } });
  }),
);

// GET /api/orders/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id)
      .populate('storeId', 'name city address phone')
      .lean();

    if (!order) throw Err.notFound('Order not found');
    if (
      order.customerId.toString() !== req.user._id.toString() &&
      !['cashier', 'manager', 'admin'].includes(req.user.role)
    ) {
      throw Err.forbidden('Not your order');
    }

    res.json({ success: true, data: { order } });
  }),
);

// POST /api/orders/:id/cancel  — customer cancels a pending order
router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw Err.notFound('Order not found');

    if (order.customerId.toString() !== req.user._id.toString() &&
        req.user.role !== 'admin') {
      throw Err.forbidden('Not your order');
    }
    if (!['pending', 'confirmed'].includes(order.status)) {
      throw Err.badRequest(`Cannot cancel an order with status "${order.status}"`);
    }

    // Release all reserved stock
    for (const rsvId of order.reservationIds) {
      const rsv = await Reservation.findById(rsvId);
      if (rsv && rsv.status === 'pending') {
        const inv = await Inventory.findOneAndUpdate(
          { productId: rsv.productId, storeId: rsv.storeId, reserved: { $gte: rsv.quantity } },
          { $inc: { reserved: -rsv.quantity } },
          { new: true },
        );
        rsv.status = 'released';
        await rsv.save();
        if (inv) {
          emitStockUpdate(rsv.storeId, rsv.productId, {
            onHand: inv.onHand, reserved: inv.reserved,
            available: Math.max(0, inv.onHand - inv.reserved),
          });
        }
      }
    }

    order.status = 'cancelled';
    order.timeline.push({ status: 'cancelled', note: req.body.reason ?? 'Cancelled by customer' });
    await order.save();

    emitOrderUpdate(order.customerId.toString(), order);
    res.json({ success: true, data: { order } });
  }),
);

// PATCH /api/orders/:id/status  — staff updates order status
router.patch(
  '/:id/status',
  authorize('cashier', 'manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw Err.notFound('Order not found');

    order.status = status;
    order.timeline.push({ status, note: note ?? '' });

    // On delivery confirmation: convert reservations → sales
    if (status === 'delivered') {
      for (const rsvId of order.reservationIds) {
        const rsv = await Reservation.findById(rsvId);
        if (rsv && rsv.status === 'pending') {
          const inv = await Inventory.findOneAndUpdate(
            { productId: rsv.productId, storeId: rsv.storeId, onHand: { $gte: rsv.quantity }, reserved: { $gte: rsv.quantity } },
            { $inc: { onHand: -rsv.quantity, reserved: -rsv.quantity } },
            { new: true },
          );
          rsv.status = 'confirmed';
          await rsv.save();
          if (inv) {
            await StockMovement.create({
              type: 'sale', productId: rsv.productId, storeId: rsv.storeId,
              quantity: rsv.quantity, beforeQty: inv.onHand + rsv.quantity, afterQty: inv.onHand,
              performedBy: req.user._id, note: `Order ${order.orderNumber}`,
            });
            emitStockUpdate(rsv.storeId, rsv.productId, {
              onHand: inv.onHand, reserved: inv.reserved,
              available: Math.max(0, inv.onHand - inv.reserved),
            });
          }
        }
      }
      if (order.payment.method === 'cod') {
        order.payment.status = 'paid';
        order.payment.paidAt = new Date();
      }
    }

    await order.save();
    emitOrderUpdate(order.customerId.toString(), order);

    // Status-change email (fire-and-forget)
    User.findById(order.customerId).then((customer) => {
      if (customer) sendOrderStatusUpdate(order, customer).catch(() => {});
    }).catch(() => {});

    res.json({ success: true, data: { order } });
  }),
);

// GET /api/orders/store/:storeId  — manager sees all store orders
router.get(
  '/store/:storeId',
  authorize('cashier', 'manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { storeId: req.params.storeId };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate('customerId', 'name phone email')
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({ success: true, data: { orders, total } });
  }),
);

export default router;
