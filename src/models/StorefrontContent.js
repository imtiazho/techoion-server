import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  hero: {
    eyebrow: String,
    title: String,
    description: String,
    linkLabel: String,
    link: String,
    image: String
  },
  sections: [{
    title: String,
    subtitle: String,
    source: { type: String, enum: ['featured', 'bestSeller', 'newest', 'discount'] },
    enabled: { type: Boolean, default: true }
  }]
}, { timestamps: true });
export default mongoose.model('StorefrontContent', schema);
