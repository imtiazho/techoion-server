import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  otpHash: { type: String, default: null },
  checkoutSessionId: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: true },
  attempts: { type: Number, default: 0, min: 0 },
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  resendCount: { type: Number, default: 0, min: 0 },
  lastSentAt: { type: Date, required: true },
  sendLockUntil: Date,
  verificationTokenHash: String,
  verificationTokenExpiresAt: Date,
  tokenUsedAt: Date,
  cleanupAt: { type: Date, required: true }
}, { timestamps: false });

schema.index({ email: 1, checkoutSessionId: 1 }, { unique: true });
schema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('EmailOtp', schema);
