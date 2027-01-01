import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  deliveryCharge: { type: Number, required: true, min: 0 },
  lowStockThreshold: { type: Number, default: 5, min: 0 }
}, { timestamps: true });
export default mongoose.model('StoreSettings', schema);
