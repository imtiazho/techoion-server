import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  slug: String, title: String, sku: String, brand: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  unitCost: { type: Number, min: 0 },
  regularPrice: Number,
  specifications: { type: Map, of: String }
}, { _id: false });

const confirmationNotificationSchema = new mongoose.Schema({
  status: { type: String, enum: ['pending', 'sending', 'sent', 'failed'], default: 'pending' },
  attemptedAt: Date,
  sentAt: Date,
  failedAt: Date,
  failureCode: String
}, { _id: false });

const schema = new mongoose.Schema({
  number: { type: String, required: true, unique: true },
  requestId: { type: String, required: true, unique: true },
  contact: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: String,
    district: { type: String, required: true },
    thana: { type: String, required: true },
    area: { type: String, required: true },
    streetAddress: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true }
  },
  items: [itemSchema],
  subtotal: Number,
  deliveryCharge: Number,
  couponCode: String,
  couponDiscount: { type: Number, default: 0 },
  total: Number,
  method: { type: String, enum: ['cod'], default: 'cod' },
  status: { type: String, enum: ['pending', 'confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned'], default: 'pending' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  codCollection: { amount: Number, date: Date, collectedBy: String },
  shipment: { courier: String, consignmentId: String, trackingUrl: String, updatedAt: Date },
  reservation: { state: { type: String, enum: ['reserved', 'released', 'consumed'], default: 'reserved' }, expiresAt: Date },
  notifications: {
    orderConfirmation: { type: confirmationNotificationSchema, default: () => ({}) }
  },
  history: [{ status: String, date: { type: Date, default: Date.now } }]
}, { timestamps: true });
schema.index({ status: 1, 'reservation.expiresAt': 1 });
export default mongoose.model('Order', schema);
