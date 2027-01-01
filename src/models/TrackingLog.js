import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  orderNumber: { type: String, required: true, index: true },
  sourceKey: { type: String, required: true },
  event: { type: String, enum: ['order_placed', 'status_changed', 'reservation_expired', 'cod_collected', 'notification', 'admin_note', 'shipment_updated'], required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned'] },
  title: { type: String, required: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 500 },
  visibility: { type: String, enum: ['customer', 'internal'], default: 'customer', index: true },
  actorType: { type: String, enum: ['customer', 'admin', 'system'], default: 'system' },
  actorId: { type: String, maxlength: 120 },
  actorName: { type: String, maxlength: 120 },
  amount: { type: Number, min: 0 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: undefined },
  createdAt: { type: Date, default: Date.now, index: true }
}, { collection: 'trackinglogs', versionKey: false });

schema.index({ order: 1, sourceKey: 1 }, { unique: true });
schema.index({ orderNumber: 1, visibility: 1, createdAt: 1 });

export default mongoose.model('TrackingLog', schema);
