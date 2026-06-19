import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const BCRYPT_ROUNDS = 12;

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  CASHIER: 'cashier',
  MANAGER: 'manager',
  ADMIN: 'admin',
});

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home' },
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    lat: Number,
    lng: Number,
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // never returned in queries unless explicitly requested
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
      required: true,
    },
    // For cashier/manager — the branch they belong to
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      default: null,
    },
    addresses: [addressSchema],
    isActive: { type: Boolean, default: true },
    // Refresh token hashes (multiple devices)
    refreshTokens: {
      type: [String],
      select: false,
      default: [],
    },
    lastLoginAt: Date,
    // Password reset
    passwordResetToken:   { type: String, select: false },
    passwordResetExpires: { type: Date,   select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokens;
        return ret;
      },
    },
  },
);

// ── Indexes ───────────────────────────────────────────────────────
// email unique index is already declared via `unique: true` on the field
userSchema.index({ role: 1, storeId: 1 });

// ── Instance methods ──────────────────────────────────────────────
userSchema.methods.comparePassword = async function (plaintext) {
  return bcrypt.compare(plaintext, this.passwordHash);
};

// ── Static helpers ────────────────────────────────────────────────
userSchema.statics.hashPassword = (plaintext) => bcrypt.hash(plaintext, BCRYPT_ROUNDS);

export const User = mongoose.model('User', userSchema);
