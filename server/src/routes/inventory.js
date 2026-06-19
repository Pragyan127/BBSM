import { Router } from 'express';
import mongoose from 'mongoose';
import { Inventory } from '../models/Inventory.js';
import { Product } from '../models/Product.js';
import { StockMovement } from '../models/StockMovement.js';
import { Reservation } from '../models/Reservation.js';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { authorize, authorizeStore } from '../middleware/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Err } from '../utils/AppError.js';
import { emitStockUpdate } from '../config/socket.js';

function broadcastStock(inv) {
  if (!inv) return;
  emitStockUpdate(inv.storeId, inv.productId, {
    onHand:    inv.onHand,
    reserved:  inv.reserved,
    available: Math.max(0, inv.onHand - inv.reserved),
  });
}

const router = Router();

const RESERVATION_TTL_MS = 15 * 60 * 1000; // 15 minutes

// ─────────────────────────────────────────────────────────────────────────────
// Staff-only routes (cashier / manager / admin)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/inventory/store/:storeId  — full stock list for a store
router.get(
  '/store/:storeId',
  authenticate,
  authorize('cashier', 'manager', 'admin'),
  authorizeStore((req) => req.params.storeId),
  asyncHandler(async (req, res) => {
    const { storeId } = req.params;
    const { search, lowStock } = req.query;

    const inventories = await Inventory.find({ storeId })
      .populate({ path: 'productId', select: 'name sku barcode category brand unit price emoji' })
      .lean();

    let result = inventories.filter((i) => i.productId);

    if (search) {
      const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      result = result.filter(
        (i) => re.test(i.productId.name) || re.test(i.productId.sku) || re.test(i.productId.brand),
      );
    }
    if (lowStock === 'true') {
      result = result.filter((i) => i.onHand <= i.reorderLevel);
    }

    const enriched = result.map((i) => ({
      ...i,
      available: Math.max(0, i.onHand - i.reserved),
      isLowStock: i.onHand <= i.reorderLevel,
    }));

    res.json({ success: true, data: { inventory: enriched, total: enriched.length } });
  }),
);

// POST /api/inventory/restock
router.post(
  '/restock',
  authenticate,
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { storeId, productId, quantity, deliveryRef, note } = req.body;
    if (!storeId || !productId || !quantity || quantity <= 0) {
      throw Err.badRequest('storeId, productId, and quantity > 0 are required');
    }
    if (req.user.role === 'manager' && req.user.storeId?.toString() !== storeId) {
      throw Err.forbidden('You can only restock your own store');
    }

    const session = await mongoose.startSession();
    let updatedInventory;
    try {
      await session.withTransaction(async () => {
        const inv = await Inventory.findOneAndUpdate(
          { productId, storeId },
          { $inc: { onHand: quantity } },
          { new: true, upsert: true, session },
        );
        await StockMovement.create([{
          type: 'restock', productId, storeId, quantity,
          beforeQty: inv.onHand - quantity, afterQty: inv.onHand,
          performedBy: req.user._id,
          deliveryRef: deliveryRef ?? '', note: note ?? '',
        }], { session });
        updatedInventory = inv;
      });
    } finally { session.endSession(); }

    broadcastStock(updatedInventory);
    res.json({ success: true, data: { inventory: updatedInventory } });
  }),
);

// POST /api/inventory/adjust
router.post(
  '/adjust',
  authenticate,
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { storeId, productId, delta, note } = req.body;
    if (!storeId || !productId || delta === undefined || !note?.trim()) {
      throw Err.badRequest('storeId, productId, delta, and note are required');
    }
    if (req.user.role === 'manager' && req.user.storeId?.toString() !== storeId) {
      throw Err.forbidden('You can only adjust your own store');
    }

    const session = await mongoose.startSession();
    let updatedInventory;
    try {
      await session.withTransaction(async () => {
        const inv = await Inventory.findOne({ productId, storeId }).session(session);
        if (!inv) throw Err.notFound('Inventory record not found');
        const newQty = inv.onHand + delta;
        if (newQty < 0) throw Err.badRequest('Adjustment would push stock negative');
        inv.onHand = newQty;
        await inv.save({ session });
        await StockMovement.create([{
          type: 'adjustment', productId, storeId, quantity: delta,
          beforeQty: inv.onHand - delta, afterQty: inv.onHand,
          performedBy: req.user._id, note,
        }], { session });
        updatedInventory = inv;
      });
    } finally { session.endSession(); }

    broadcastStock(updatedInventory);
    res.json({ success: true, data: { inventory: updatedInventory } });
  }),
);

// GET /api/inventory/movements/store/:storeId
router.get(
  '/movements/store/:storeId',
  authenticate,
  authorize('cashier', 'manager', 'admin'),
  authorizeStore((req) => req.params.storeId),
  asyncHandler(async (req, res) => {
    const movements = await StockMovement.find({ storeId: req.params.storeId })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('productId', 'name sku emoji')
      .populate('performedBy', 'name email')
      .lean();
    res.json({ success: true, data: { movements } });
  }),
);

// GET /api/inventory/low-stock/store/:storeId
router.get(
  '/low-stock/store/:storeId',
  authenticate,
  authorize('cashier', 'manager', 'admin'),
  authorizeStore((req) => req.params.storeId),
  asyncHandler(async (req, res) => {
    const items = await Inventory.find({
      storeId: req.params.storeId,
      $expr: { $lte: ['$onHand', '$reorderLevel'] },
    })
      .populate('productId', 'name sku emoji category brand')
      .lean();
    res.json({ success: true, data: { items, count: items.length } });
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// Phase 3 — Atomic reservation operations (customer-facing)
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/inventory/reserve
// Atomically reserve N units.  Exactly floor(available/qty) concurrent callers succeed.
// Uses a single findOneAndUpdate with a conditional — no transaction needed, inherently atomic.
router.post(
  '/reserve',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const { storeId, productId, quantity, cartId } = req.body;

    if (!storeId || !productId || !quantity || quantity <= 0 || !cartId) {
      throw Err.badRequest('storeId, productId, quantity > 0, and cartId are required');
    }

    // THE KEY ATOMIC GUARANTEE:
    // Condition checks and increment happen in a single server-side operation.
    // 50 concurrent requests against available=10 → exactly 10 succeed.
    const inv = await Inventory.findOneAndUpdate(
      {
        productId,
        storeId,
        // Only update if (onHand - reserved) >= quantity
        $expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, quantity] },
      },
      { $inc: { reserved: quantity } },
      { new: true },
    );

    if (!inv) {
      // Either no inventory record or insufficient available stock
      const exists = await Inventory.findOne({ productId, storeId }).lean();
      if (!exists) throw Err.notFound('No inventory record for this product at this store');
      const available = Math.max(0, exists.onHand - exists.reserved);
      throw Err.conflict(
        `Insufficient stock. Requested: ${quantity}, available: ${available}`,
        'OUT_OF_STOCK',
      );
    }

    // Record the reservation for tracking / expiry
    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);
    const reservation = await Reservation.create({
      cartId, productId, storeId, quantity, expiresAt, status: 'pending',
    });

    await StockMovement.create({
      type: 'reservation', productId, storeId, quantity,
      beforeQty: inv.reserved - quantity, afterQty: inv.reserved,
      performedBy: req.user?._id ?? null,
      note: `cartId: ${cartId}`,
    });

    broadcastStock(inv);
    res.json({
      success: true,
      data: {
        reservationId: reservation._id,
        reserved: quantity,
        available: Math.max(0, inv.onHand - inv.reserved),
        expiresAt,
      },
    });
  }),
);

// POST /api/inventory/release
// Release a specific reservation (cart item removed / cart abandoned).
router.post(
  '/release',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const { reservationId, cartId } = req.body;
    if (!reservationId && !cartId) {
      throw Err.badRequest('reservationId or cartId is required');
    }

    const query = reservationId
      ? { _id: reservationId, status: 'pending' }
      : { cartId, status: 'pending' };

    const reservations = await Reservation.find(query);
    if (reservations.length === 0) {
      return res.json({ success: true, data: { released: 0 } });
    }

    let totalReleased = 0;
    for (const r of reservations) {
      const inv = await Inventory.findOneAndUpdate(
        { productId: r.productId, storeId: r.storeId, reserved: { $gte: r.quantity } },
        { $inc: { reserved: -r.quantity } },
        { new: true },
      );
      if (inv) {
        r.status = 'released';
        await r.save();
        await StockMovement.create({
          type: 'release', productId: r.productId, storeId: r.storeId, quantity: r.quantity,
          beforeQty: inv.reserved + r.quantity, afterQty: inv.reserved,
          performedBy: req.user?._id ?? null,
          note: `cartId: ${r.cartId}`,
        });
        totalReleased += r.quantity;
      }
    }

    // Broadcast updated stock for each released product
    for (const r of reservations) {
      const updated = await Inventory.findOne({ productId: r.productId, storeId: r.storeId }).lean();
      if (updated) broadcastStock(updated);
    }
    res.json({ success: true, data: { released: totalReleased } });
  }),
);

// POST /api/inventory/confirm-sale
// Convert reservation → confirmed sale: decrement onHand + reserved together.
router.post(
  '/confirm-sale',
  authenticate,
  authorize('cashier', 'manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { reservationId, cartId, storeId } = req.body;
    if (!reservationId && !cartId) {
      throw Err.badRequest('reservationId or cartId is required');
    }

    const query = reservationId
      ? { _id: reservationId, status: 'pending' }
      : { cartId, storeId, status: 'pending' };

    const reservations = await Reservation.find(query);
    if (reservations.length === 0) throw Err.notFound('No pending reservation found');

    const confirmed = [];
    for (const r of reservations) {
      const inv = await Inventory.findOneAndUpdate(
        {
          productId: r.productId, storeId: r.storeId,
          onHand: { $gte: r.quantity },
          reserved: { $gte: r.quantity },
        },
        { $inc: { onHand: -r.quantity, reserved: -r.quantity } },
        { new: true },
      );

      if (!inv) throw Err.conflict(`Inventory mismatch for product ${r.productId}`);

      r.status = 'confirmed';
      await r.save();

      await StockMovement.create({
        type: 'sale', productId: r.productId, storeId: r.storeId, quantity: r.quantity,
        beforeQty: inv.onHand + r.quantity, afterQty: inv.onHand,
        performedBy: req.user._id,
        note: `cartId: ${r.cartId}`,
      });

      broadcastStock(inv);
      confirmed.push({ productId: r.productId, quantity: r.quantity, onHand: inv.onHand });
    }

    res.json({ success: true, data: { confirmed } });
  }),
);

// POST /api/inventory/bulk-reserve
// Reserve multiple products in one request (used at cart checkout).
// All-or-nothing: if any product is unavailable the whole call fails.
router.post(
  '/bulk-reserve',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const { storeId, cartId, items } = req.body;
    // items: [{ productId, quantity }]

    if (!storeId || !cartId || !Array.isArray(items) || items.length === 0) {
      throw Err.badRequest('storeId, cartId, and items[] are required');
    }

    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);
    const reserved = [];
    const failed  = [];

    // Process each item; collect failures before doing anything
    // Pre-flight check — no writes yet
    for (const { productId, quantity } of items) {
      if (!productId || !quantity || quantity <= 0) {
        throw Err.badRequest('Each item needs productId and quantity > 0');
      }
      const inv = await Inventory.findOne({ productId, storeId }).lean();
      const available = inv ? Math.max(0, inv.onHand - inv.reserved) : 0;
      if (available < quantity) {
        failed.push({ productId, requested: quantity, available });
      }
    }

    if (failed.length > 0) {
      throw Err.conflict(
        `${failed.length} product(s) have insufficient stock`,
        'BULK_OUT_OF_STOCK',
        { failed },
      );
    }

    // All available — now atomically reserve each
    for (const { productId, quantity } of items) {
      const inv = await Inventory.findOneAndUpdate(
        {
          productId, storeId,
          $expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, quantity] },
        },
        { $inc: { reserved: quantity } },
        { new: true },
      );

      if (!inv) {
        // Race condition — another request grabbed the last units between pre-flight and write.
        // Release everything reserved so far in this request.
        for (const r of reserved) {
          await Inventory.findOneAndUpdate(
            { productId: r.productId, storeId, reserved: { $gte: r.quantity } },
            { $inc: { reserved: -r.quantity } },
          );
          await Reservation.deleteOne({ _id: r.reservationId });
        }
        throw Err.conflict(`Stock depleted for product ${productId} during bulk reserve`);
      }

      const reservation = await Reservation.create({
        cartId, productId, storeId, quantity, expiresAt, status: 'pending',
      });

      await StockMovement.create({
        type: 'reservation', productId, storeId, quantity,
        beforeQty: inv.reserved - quantity, afterQty: inv.reserved,
        performedBy: req.user?._id ?? null,
        note: `bulk cartId: ${cartId}`,
      });

      reserved.push({ productId, quantity, reservationId: reservation._id });
    }

    res.json({ success: true, data: { reservations: reserved, expiresAt } });
  }),
);

// POST /api/inventory/expire-reservations
// Release stock for all reservations past their expiresAt.
// Call this from a cron/scheduler — safe to call repeatedly.
router.post(
  '/expire-reservations',
  authenticate,
  authorize('manager', 'admin'),
  asyncHandler(async (_req, res) => {
    const expired = await Reservation.find({ status: 'pending', expiresAt: { $lte: new Date() } });

    let count = 0;
    for (const r of expired) {
      const inv = await Inventory.findOneAndUpdate(
        { productId: r.productId, storeId: r.storeId, reserved: { $gte: r.quantity } },
        { $inc: { reserved: -r.quantity } },
        { new: true },
      );
      if (inv) {
        r.status = 'expired';
        await r.save();
        count++;
      }
    }

    res.json({ success: true, data: { expired: count } });
  }),
);

export default router;
