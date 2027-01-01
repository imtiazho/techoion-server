import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true, min: 0 },
  minimumSubtotal: { type: Number, default: 0, min: 0 },
  startsAt: Date,
  endsAt: Date,
  maximumUses: { type: Number, min: 1 },
  uses: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('Coupon', schema);
