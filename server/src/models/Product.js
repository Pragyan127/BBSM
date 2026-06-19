import mongoose from 'mongoose';

export const CATEGORIES = Object.freeze([
  'Vegetables & Fruits',
  'Dairy & Eggs',
  'Staples & Grains',
  'Snacks & Beverages',
  'Personal Care',
  'Household',
  'Meat & Seafood',
  'Bakery',
  'Frozen Foods',
  'Baby & Kids',
]);

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    barcode: { type: String, unique: true, sparse: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, trim: true, default: '' },
    category: { type: String, required: true, enum: CATEGORIES },
    subcategory: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    unit: { type: String, required: true, trim: true }, // "500g", "1L", "1 pc"
    price: { type: Number, required: true, min: 0 },   // selling price in NPR
    mrp: { type: Number, required: true, min: 0 },     // max retail price
    images: { type: [String], default: [] },
    emoji: { type: String, default: '🛒' },            // display emoji for placeholder
    tags: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ── Indexes ───────────────────────────────────────────────────────
productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1 });
// slug unique index declared on field definition — no duplicate needed
productSchema.index({ isActive: 1, createdAt: -1 });

// ── Virtual: discount % ───────────────────────────────────────────
productSchema.virtual('discountPct').get(function () {
  if (!this.mrp || this.mrp <= this.price) { return 0; }
  return Math.round(((this.mrp - this.price) / this.mrp) * 100);
});

productSchema.set('toJSON', { virtuals: true });

export const Product = mongoose.model('Product', productSchema);
