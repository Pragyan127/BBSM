import mongoose from 'mongoose';

export const STORE_STATUS = Object.freeze({
  ACTIVE:      'active',
  MAINTENANCE: 'maintenance',
  CLOSED:      'closed',
});

const openingHoursSchema = new mongoose.Schema(
  {
    day:   { type: Number, min: 0, max: 6 },
    open:  String,
    close: String,
  },
  { _id: false },
);

const storeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    city:    { type: String, required: true },
    province:{ type: String, default: '' },
    phone:   String,
    email:   String,
    location: {
      type:        { type: String, enum: ['Point'], required: true, default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    deliveryRadiusKm: { type: Number, default: 25, min: 1 },
    status: {
      type:    String,
      enum:    Object.values(STORE_STATUS),
      default: STORE_STATUS.ACTIVE,
    },
    // Human-readable reason shown on UI when not active
    statusNote: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    openingHours: [openingHoursSchema],
    imageUrl: String,
  },
  { timestamps: true, toJSON: { virtuals: true } },
);

storeSchema.index({ location: '2dsphere' });
storeSchema.index({ status: 1 });
storeSchema.index({ isActive: 1 });

storeSchema.virtual('lat').get(function () { return this.location?.coordinates?.[1]; });
storeSchema.virtual('lng').get(function () { return this.location?.coordinates?.[0]; });

export const Store = mongoose.model('Store', storeSchema);
