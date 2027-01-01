import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  reviewerName: { type: String, required: true, trim: true, maxlength: 80 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  isSample: { type: Boolean, default: false },
  visible: { type: Boolean, default: true }
}, { timestamps: true });

reviewSchema.index({ product: 1, createdAt: -1 });
export default mongoose.model('Review', reviewSchema);
