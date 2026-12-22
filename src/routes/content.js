import { Router } from 'express';
import StorefrontContent from '../models/StorefrontContent.js';
import Article from '../models/Article.js';

const router = Router();
router.get('/storefront', async (_request, response) => {
  response.json({ data: await StorefrontContent.findOne({ key: 'home' }).lean() });
});
router.get('/articles', async (request, response) => {
  const kind = request.query.kind === 'page' ? 'page' : 'blog';
  const items = await Article.find({ kind, published: true }).select('-body').sort({ publishedAt: -1 }).limit(50).lean();
  response.json({ data: items });
});
router.get('/articles/:slug', async (request, response) => {
  const article = await Article.findOne({ slug: request.params.slug, published: true }).lean();
  if (!article) return response.status(404).json({ error: 'Article not found' });
  response.json({ data: article });
});
export default router;
