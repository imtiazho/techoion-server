import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';

try {
  await connectDatabase();
  const products = await Product.find({ active: true }).select('_id title').sort({ title: 1 }).lean();
  let added = 0;
  for (const [index, product] of products.entries()) {
    const exists = await Review.exists({ product: product._id, isSample: true });
    if (exists) continue;
    await Review.create({
      product: product._id,
      reviewerName: 'Demo customer',
      title: 'Sample product feedback',
      body: `This is example review data for ${product.title}. Replace it with a real customer review when available.`,
      rating: index % 4 === 0 ? 4 : 5,
      isSample: true
    });
    added += 1;
  }
  console.log(`Sample reviews added: ${added}; active products checked: ${products.length}`);
} catch (error) {
  console.error('Review seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
