import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  summary: String,
  coverImage: String,
  body: { type: String, required: true },
  kind: { type: String, enum: ['blog', 'page'], required: true },
  published: { type: Boolean, default: false },
  publishedAt: Date
}, { timestamps: true });
schema.index({ kind: 1, published: 1, publishedAt: -1 });
export default mongoose.model('Article', schema);
