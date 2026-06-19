import { Router } from 'express';
import path from 'path';
import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { productQuerySchema } from '../validators/productSchemas.js';
import { Err } from '../utils/AppError.js';
import { upload } from '../middleware/upload.js';
import { env } from '../config/env.js';

const router = Router();

// GET /api/products?category=&search=&storeId=&page=&limit=&sort=
router.get(
  '/',
  validateQuery(productQuerySchema),
  asyncHandler(async (req, res) => {
    const { category, search, storeId, page, limit, sort } = req.query;

    const filter = { isActive: true };
    if (category) { filter.category = category; }

    if (search) {
      // Regex search across name, brand, tags — avoids $text + $or incompatibility
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = { $regex: escaped, $options: 'i' };
      filter.$or = [
        { name: re },
        { brand: re },
        { tags: re },
        { subcategory: re },
      ];
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
      discount: { mrp: -1 },
    };

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortMap[sort]).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    // Attach real available stock if storeId provided
    let productsWithStock = products;
    if (storeId) {
      const ids = products.map((p) => p._id);
      const inventories = await Inventory.find({ productId: { $in: ids }, storeId }).lean();
      const stockMap = Object.fromEntries(
        inventories.map((i) => [
          i.productId.toString(),
          {
            onHand:    i.onHand,
            reserved:  i.reserved,
            available: Math.max(0, i.onHand - i.reserved), // virtual, must compute manually from lean()
            isLowStock: i.onHand <= i.reorderLevel,
          },
        ]),
      );
      productsWithStock = products.map((p) => ({
        ...p,
        // stock is null when no inventory record exists for this store (unknown, not zero)
        stock: stockMap[p._id.toString()] ?? null,
        discountPct: p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0,
      }));
    } else {
      productsWithStock = products.map((p) => ({
        ...p,
        discountPct: p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0,
      }));
    }

    res.json({
      success: true,
      data: {
        products: productsWithStock,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  }),
);

// GET /api/products/categories  — return category list with counts
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data: { categories: counts } });
  }),
);

// GET /api/products/lookup/barcode/:barcode  (staff only)
router.get(
  '/lookup/barcode/:barcode',
  authenticate,
  authorize('cashier', 'manager', 'admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ barcode: req.params.barcode, isActive: true }).lean();
    if (!product) { throw Err.notFound('Product not found for this barcode'); }
    res.json({ success: true, data: { product } });
  }),
);

// GET /api/products/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { storeId } = req.query;
    const product = await Product.findById(req.params.id).lean();
    if (!product || !product.isActive) { throw Err.notFound('Product not found'); }
    const discountPct = product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

    let stock = null;
    if (storeId) {
      const inv = await Inventory.findOne({ productId: product._id, storeId }).lean();
      if (inv) {
        stock = {
          onHand: inv.onHand,
          reserved: inv.reserved,
          available: Math.max(0, inv.onHand - inv.reserved),
          isLowStock: inv.onHand <= inv.reorderLevel,
        };
      }
    }

    // Related products (same category, limit 8)
    const related = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
      isActive: true,
    }).limit(8).lean();

    res.json({ success: true, data: { product: { ...product, discountPct, stock }, related } });
  }),
);

// POST /api/products  (manager/admin)
router.post(
  '/',
  authenticate,
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: { product } });
  }),
);

// PATCH /api/products/:id  (manager/admin)
router.patch(
  '/:id',
  authenticate,
  authorize('manager', 'admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) { throw Err.notFound('Product not found'); }
    res.json({ success: true, data: { product } });
  }),
);

// DELETE /api/products/:id  (admin only — soft delete)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true },
    );
    if (!product) throw Err.notFound('Product not found');
    res.json({ success: true, message: 'Product deactivated' });
  }),
);

// POST /api/products/:id/image  — upload product image (manager/admin)
router.post(
  '/:id/image',
  authenticate,
  authorize('manager', 'admin'),
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw Err.badRequest('No image file provided');

    const product = await Product.findById(req.params.id);
    if (!product) throw Err.notFound('Product not found');

    // Build a publicly accessible URL (served via static middleware in app.js)
    const imageUrl = `/uploads/${req.file.filename}`;
    product.images = [imageUrl, ...(product.images ?? [])].slice(0, 5); // keep max 5
    await product.save();

    res.json({ success: true, data: { imageUrl, product } });
  }),
);

export default router;
