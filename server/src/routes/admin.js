import { Router } from 'express';
import { User } from '../models/User.js';
import { Store } from '../models/Store.js';
import { Order } from '../models/Order.js';
import { Inventory } from '../models/Inventory.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Err } from '../utils/AppError.js';

const router = Router();

router.use(authenticate);

// ── Analytics (manager + admin) ───────────────────────────────────────────────
router.get(
  '/analytics',
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const { storeId, days = 30 } = req.query;

    // Managers can only see their own store
    const resolvedStoreId = req.user.role === 'manager'
      ? (req.user.storeId?.toString() ?? storeId)
      : storeId;

    const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);
    const matchFilter = {
      createdAt: { $gte: since },
      ...(resolvedStoreId ? { storeId: resolvedStoreId } : {}),
    };

    const [
      revenueData,
      ordersByStatus,
      topProducts,
      dailyRevenue,
      totalOrders,
    ] = await Promise.all([
      // Total revenue (delivered orders only)
      Order.aggregate([
        { $match: { ...matchFilter, status: 'delivered' } },
        { $group: { _id: null, revenue: { $sum: '$pricing.total' }, count: { $sum: 1 } } },
      ]),

      // Orders by status
      Order.aggregate([
        { $match: matchFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Top 8 products by quantity sold
      Order.aggregate([
        { $match: { ...matchFilter, status: { $in: ['delivered', 'shipped', 'packed', 'confirmed'] } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.productId', name: { $first: '$items.name' }, emoji: { $first: '$items.emoji' }, totalQty: { $sum: '$items.qty' }, totalRevenue: { $sum: '$items.subtotal' } } },
        { $sort: { totalQty: -1 } },
        { $limit: 8 },
      ]),

      // Daily revenue for chart (last `days` days)
      Order.aggregate([
        { $match: { ...matchFilter, status: 'delivered' } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$pricing.total' },
          orders:  { $sum: 1 },
        }},
        { $sort: { _id: 1 } },
      ]),

      // Total orders count
      Order.countDocuments(matchFilter),
    ]);

    res.json({
      success: true,
      data: {
        revenue:       revenueData[0]?.revenue ?? 0,
        deliveredOrders: revenueData[0]?.count ?? 0,
        totalOrders,
        ordersByStatus,
        topProducts,
        dailyRevenue,
      },
    });
  }),
);

// ── Admin-only routes below ───────────────────────────────────────────────────
router.use(authorize('admin'));

// GET /api/admin/employees  — list all staff (cashier + manager + admin)
router.get(
  '/employees',
  asyncHandler(async (_req, res) => {
    const employees = await User.find({ role: { $in: ['cashier', 'manager', 'admin'] } })
      .populate('storeId', 'name city code')
      .sort({ role: 1, name: 1 })
      .lean();
    res.json({ success: true, data: { employees, total: employees.length } });
  }),
);

// POST /api/admin/employees  — create a new employee account
router.post(
  '/employees',
  asyncHandler(async (req, res) => {
    const { name, email, phone, password, role, storeId } = req.body;

    if (!name || !email || !password || !role) {
      throw Err.badRequest('name, email, password, and role are required');
    }
    if (!['cashier', 'manager', 'admin'].includes(role)) {
      throw Err.badRequest('role must be cashier, manager, or admin');
    }
    if ((role === 'cashier' || role === 'manager') && !storeId) {
      throw Err.badRequest('storeId is required for cashier and manager roles');
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) throw Err.conflict('An account with this email already exists');

    if (storeId) {
      const store = await Store.findById(storeId);
      if (!store) throw Err.notFound('Store not found');
    }

    const passwordHash = await User.hashPassword(password);
    const employee = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim(),
      passwordHash,
      role,
      storeId: storeId || null,
    });

    const populated = await employee.populate('storeId', 'name city code');
    res.status(201).json({ success: true, data: { employee: populated } });
  }),
);

// PATCH /api/admin/employees/:id  — update role / store / active status
router.patch(
  '/employees/:id',
  asyncHandler(async (req, res) => {
    const { role, storeId, isActive, phone, name } = req.body;
    const employee = await User.findById(req.params.id);
    if (!employee) throw Err.notFound('Employee not found');

    if (role !== undefined) {
      if (!['cashier', 'manager', 'admin'].includes(role)) {
        throw Err.badRequest('role must be cashier, manager, or admin');
      }
      employee.role = role;
    }
    if (storeId !== undefined) employee.storeId = storeId || null;
    if (isActive !== undefined) employee.isActive = Boolean(isActive);
    if (name !== undefined) employee.name = name.trim();
    if (phone !== undefined) employee.phone = phone.trim();

    await employee.save();
    const populated = await employee.populate('storeId', 'name city code');
    res.json({ success: true, data: { employee: populated } });
  }),
);

// POST /api/admin/employees/:id/reset-password
router.post(
  '/employees/:id/reset-password',
  asyncHandler(async (req, res) => {
    const { password } = req.body;
    if (!password || password.length < 6) {
      throw Err.badRequest('New password must be at least 6 characters');
    }
    const employee = await User.findById(req.params.id);
    if (!employee) throw Err.notFound('Employee not found');

    employee.passwordHash = await User.hashPassword(password);
    employee.refreshTokens = []; // invalidate all sessions
    await employee.save();

    res.json({ success: true, message: 'Password reset. All sessions have been signed out.' });
  }),
);

export default router;
