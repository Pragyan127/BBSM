import mongoose from 'mongoose';

export const RESERVATION_STATUS = Object.freeze({
  PENDING:   'pending',    // held in cart, not yet paid
  CONFIRMED: 'confirmed',  // payment successful, stock decremented
  RELEASED:  'released',   // cart abandoned / item removed
  EXPIRED:   'expired',    // TTL passed, cleaned up by expiry job
});

const reservationSchema = new mongoose.Schema(
  {
    cartId:    { type: String, required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    storeId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Store',   required: true },
    quantity:  { type: Number, required: true, min: 1 },
    status:    { type: String, enum: Object.values(RESERVATION_STATUS), default: 'pending' },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

reservationSchema.index({ productId: 1, storeId: 1, status: 1 });
reservationSchema.index({ cartId: 1, status: 1 });

export const Reservation = mongoose.model('Reservation', reservationSchema);
