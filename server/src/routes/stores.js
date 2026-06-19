import { Router } from 'express';
import { Store } from '../models/Store.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateQuery } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { nearbyQuerySchema } from '../validators/productSchemas.js';
import { findNearbyStores } from '../services/storeService.js';
import { Err } from '../utils/AppError.js';

const router = Router();

// GET /api/stores
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const stores = await Store.find({ isActive: true })
      .select('-__v')
      .lean();
    res.json({ success: true, data: { stores } });
  }),
);

// GET /api/stores/nearby?lat=&lng=
router.get(
  '/nearby',
  validateQuery(nearbyQuerySchema),
  asyncHandler(async (req, res) => {
    const { lat, lng } = req.query;
    const result = await findNearbyStores(lat, lng);
    res.json({ success: true, data: result });
  }),
);

// GET /api/stores/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const store = await Store.findById(req.params.id).lean();
    if (!store) { throw Err.notFound('Store not found'); }
    res.json({ success: true, data: { store } });
  }),
);

// POST /api/stores  (admin only)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const store = await Store.create(req.body);
    res.status(201).json({ success: true, data: { store } });
  }),
);

export default router;
