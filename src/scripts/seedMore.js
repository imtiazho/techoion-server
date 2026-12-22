import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { getDemoProducts } from './demoCatalog.js';
import { generateDemoImage } from './demoImages.js';

try {
  const products = getDemoProducts();
  const images = [];
  for (const [index, product] of products.entries()) {
    images.push(await generateDemoImage(product, index));
  }
  await connectDatabase();
  const categories = await Category.find({ slug: { $in: [...new Set(products.map(item => item.category))] } }).lean();
  const categoryIds = new Map(categories.map(category => [category.slug, category._id]));
  const missing = [...new Set(products.map(item => item.category))].filter(slug => !categoryIds.has(slug));
  if (missing.length) throw new Error('Missing categories: ' + missing.join(', ' ) + '. Run npm run seed first.');
  const seededAt = new Date();
  const operations = products.map((product, index) => {
    const fields = { ...product };
    delete fields.type;
    delete fields.category;
    return { updateOne: {
      filter: { sku: product.sku },
      update: { $setOnInsert: { ...fields, category: categoryIds.get(product.category), images: [images[index]], createdAt: seededAt, updatedAt: seededAt } },
      upsert: true
    } };
  });
  const result = await Product.bulkWrite(operations, { timestamps: false });
  await Product.updateMany(
    { sku: { $in: products.map(product => product.sku) }, createdAt: { $exists: false } },
    { $set: { createdAt: seededAt, updatedAt: seededAt } },
    { timestamps: false }
  );
  console.log('New products:', result.upsertedCount, 'Existing demo SKUs preserved:', result.matchedCount);
  const counts = await Product.aggregate([{ $match: { sku: /^DEMO-/ } }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  console.log('Categories with demo products:', counts.length);
} catch (error) {
  console.error('Demo seed failed:', error.name, error.message.startsWith('Missing categories:') ? error.message : '');
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }
