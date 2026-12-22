import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  icon: { type: String, default: 'grid' },
  position: { type: Number, default: 0 },
  attributes: [{
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ['text', 'number', 'boolean', 'select', 'multi-select', 'range'], default: 'select' },
    options: [String]
  }],
  active: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Category', categorySchema);
