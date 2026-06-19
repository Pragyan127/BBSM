import mongoose from 'mongoose';

export const ORDER_STATUS = Object.freeze({
  PENDING:   'pending',
  CONFIRMED: 'confirmed',
  PACKED:    'packed',
  SHIPPED:   'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

export const PAYMENT_METHOD = Object.freeze({
  COD:     'cod',
  ESEWA:   'esewa',
  KHALTI:  'khalti',
  FONEPAY: 'fonepay',
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID:    'paid',
  FAILED:  'failed',
  REFUNDED:'refunded',
});

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name:      { type: String, required: true },
  emoji:     { type: String, default: '🛒' },
  sku:       String,
  price:     { type: Number, required: true },
  qty:       { type: Number, required: true, min: 1 },
  subtotal:  { type: Number, required: true },
}, { _id: false });

const timelineSchema = new mongoose.Schema({
  status: { type: String, required: true },
  at:     { type: Date, default: Date.now },
  note:   { type: String, default: '' },
}, { _id: false });

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },  // BB-2024-00001
    customerId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    storeId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },

    items: [orderItemSchema],

    pricing: {
      subtotal:  { type: Number, required: true },
      delivery:  { type: Number, default: 0 },
      discount:  { type: Number, default: 0 },
      total:     { type: Number, required: true },
    },

    delivery: {
      name:    String,
      phone:   String,
      address: String,
      city:    String,
      notes:   String,
    },

    payment: {
      method:                  { type: String, enum: Object.values(PAYMENT_METHOD), required: true },
      status:                  { type: String, enum: Object.values(PAYMENT_STATUS), default: 'pending' },
      txnRef:                  { type: String, default: '' },
      paidAt:                  Date,
      // eSewa v2
      esewaTransactionUuid:    { type: String },
      esewaRefId:              { type: String },
      // Khalti v2
      khaltiPidx:              { type: String },
      khaltiTransactionId:     { type: String },
      // FonePay
      fonepayPRN:              { type: String },
      fonepayBankRef:          { type: String },
    },

    status:   { type: String, enum: Object.values(ORDER_STATUS), default: 'pending' },
    timeline: [timelineSchema],

    // Links to Phase 3 reservations confirmed on checkout
    reservationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Reservation' }],
  },
  { timestamps: true },
);

// Auto-generate order number before save
orderSchema.pre('save', async function (next) {
  if (this.isNew && !this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    const year  = new Date().getFullYear();
    this.orderNumber = `BB-${year}-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ storeId: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

export const Order = mongoose.model('Order', orderSchema);
