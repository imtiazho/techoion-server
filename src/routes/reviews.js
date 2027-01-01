import { Router } from 'express';
import Product from '../models/Product.js';
import Review from '../models/Review.js';

const router = Router({ mergeParams: true });

router.get('/:slug/reviews', async (request, response) => {
  const product = await Product.findOne({ slug: request.params.slug, active: true }).select('_id').lean();
  if (!product) return response.status(404).json({ error: 'Product not found' });
  const [items, totals] = await Promise.all([
    Review.find({ product: product._id, visible: { $ne: false } }).sort({ createdAt: -1 }).limit(100).lean(),
    Review.aggregate([
      { $match: { product: product._id, visible: { $ne: false } } },
      { $group: { _id: '$rating', count: { $sum: 1 }, average: { $avg: '$rating' }, total: { $sum: 1 } } }
    ])
  ]);
  const total = totals.reduce((sum, row) => sum + row.count, 0);
  const ratingCounts = Object.fromEntries([1, 2, 3, 4, 5].map(rating => [rating, totals.find(row => row._id === rating)?.count || 0]));
  const averageRating = total ? totals.reduce((sum, row) => sum + row._id * row.count, 0) / total : 0;
  response.json({ data: { items, summary: { total, averageRating, ratingCounts } } });
});

router.post('/:slug/reviews', async (request, response) => {
  const product = await Product.findOne({ slug: request.params.slug, active: true }).select('_id').lean();
  if (!product) return response.status(404).json({ error: 'Product not found' });
  const reviewerName = String(request.body.reviewerName || '').trim();
  const title = String(request.body.title || '').trim();
  const body = String(request.body.body || '').trim();
  const rating = Number(request.body.rating);
  if (!reviewerName || reviewerName.length > 80 || !title || title.length > 120 || !body || body.length > 2000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return response.status(400).json({ error: 'Enter a name, a short title, a review up to 2,000 characters, and a rating from 1 to 5.' });
  }
  const review = await Review.create({ product: product._id, reviewerName, title, body, rating });
  response.status(201).json({ data: review });
});

export default router;
