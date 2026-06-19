import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
    onHand: { type: Number, required: true, min: 0, default: 0 },
    reserved: { type: Number, required: true, min: 0, default: 0 },
    reorderLevel: { type: Number, default: 10 },
  },
  { timestamps: true },
);

// ── Indexes ───────────────────────────────────────────────────────
inventorySchema.index({ productId: 1, storeId: 1 }, { unique: true });
inventorySchema.index({ storeId: 1, onHand: 1 });

// ── Virtual: available stock ──────────────────────────────────────
inventorySchema.virtual('available').get(function () {
  return Math.max(0, this.onHand - this.reserved);
});

inventorySchema.set('toJSON', { virtuals: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);
