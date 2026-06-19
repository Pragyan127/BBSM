import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['restock', 'sale', 'adjustment', 'reservation', 'release'],
      required: true,
    },
    productId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    storeId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Store',   required: true },
    quantity:    { type: Number, required: true },
    beforeQty:   { type: Number, required: true },
    afterQty:    { type: Number, required: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    orderId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    saleId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Sale',  default: null },
    note:        { type: String, default: '' },
    deliveryRef: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

stockMovementSchema.index({ storeId: 1, createdAt: -1 });
stockMovementSchema.index({ productId: 1, storeId: 1, createdAt: -1 });

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
