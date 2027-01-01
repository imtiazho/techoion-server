import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  sku: { type: String, required: true, unique: true },
  brand: { type: String, required: true, index: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  images: [String],
  regularPrice: { type: Number, required: true, min: 0 },
  sellingPrice: { type: Number, required: true, min: 0 },
  costPrice: { type: Number, min: 0, default: null },
  stock: { type: Number, required: true, min: 0 },
  reserved: { type: Number, default: 0, min: 0 },
  componentType: { type: String, enum: ['cpu', 'motherboard', 'memory', 'gpu', 'storage', 'psu', 'case', 'cooler'] },
  warranty: String,
  description: String,
  highlights: [String],
  specifications: { type: Map, of: String, default: {} },
  featured: { type: Boolean, default: false },
  bestSeller: { type: Boolean, default: false },
  flashSale: {
    enabled: { type: Boolean, default: false },
    discountPercent: { type: Number, min: 1, max: 90 },
    startsAt: Date,
    endsAt: Date
  },
  active: { type: Boolean, default: false }
}, { timestamps: true });

productSchema.index({ title: 'text', brand: 'text', sku: 'text' });
productSchema.index({ category: 1, active: 1, sellingPrice: 1 });
productSchema.pre('validate', function () {
  if (this.sellingPrice > this.regularPrice) {
    this.invalidate('sellingPrice', 'Selling price cannot exceed regular price');
  }
});

export default mongoose.model('Product', productSchema);
