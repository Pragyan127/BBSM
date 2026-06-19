import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userRole: { type: String, required: true },
    action: { type: String, required: true },    // e.g. 'INVENTORY_ADJUST'
    resource: { type: String },                   // e.g. 'inventory/<id>'
    ip: String,
    userAgent: String,
    outcome: { type: String, enum: ['success', 'failure'], required: true },
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    meta: mongoose.Schema.Types.Mixed,
  },
  {
    // createdAt only — audit log is immutable so updatedAt is meaningless
    timestamps: { createdAt: true, updatedAt: false },
  },
);

// ── Indexes ───────────────────────────────────────────────────────
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

// Prevent updates and deletes at the model level
auditLogSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany'], function () {
  throw new Error('AuditLog is append-only');
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
