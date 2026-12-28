import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true }
}, { timestamps: false });

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('OtpRateLimit', schema);
