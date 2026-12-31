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
  banners: [{
    slot: { type: String, enum: ['main', 'rightTop', 'rightBottom'], required: true },
    image: { type: String, default: '' },
    alt: { type: String, default: '' },
    link: { type: String, default: '/products' },
    enabled: { type: Boolean, default: true },
    position: { type: Number, default: 0 }
  }],
  sections: [{
    title: String,
    subtitle: String,
    source: { type: String, enum: ['featured', 'bestSeller', 'newest', 'discount'] },
    enabled: { type: Boolean, default: true },
    position: { type: Number, default: 0 }
  }]
}, { timestamps: true });
export default mongoose.model('StorefrontContent', schema);
