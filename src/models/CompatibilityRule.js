import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  leftType: { type: String, required: true },
  rightType: { type: String, required: true },
  leftKey: { type: String, required: true },
  rightKey: { type: String, required: true },
  label: { type: String, required: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });
schema.index({ leftType: 1, rightType: 1 }, { unique: true });
export default mongoose.model('CompatibilityRule', schema);
