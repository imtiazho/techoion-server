import { Router } from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Article from '../models/Article.js';

const router = Router();
router.get('/', async (_request, response) => {
  const base = process.env.APP_BASE_URL?.replace(/\/$/, '');
  if (!base) return response.status(503).json({ error: 'Set APP_BASE_URL to publish the sitemap.' });
  const urls = [base, base + '/products', base + '/pc-builder'];
  const sources = [
    [Product, { active: true }, '/product/'],
    [Category, { active: true }, '/products?category='],
    [Article, { published: true }, '/articles/']
  ];
  for (const [model, filter, prefix] of sources) {
    for await (const record of model.find(filter).select('slug').lean().cursor()) {
      urls.push(base + prefix + encodeURIComponent(record.slug));
    }
  }
  const escapeXml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  response.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map(url => '<url><loc>' + escapeXml(url) + '</loc></url>').join('') + '</urlset>');
});
export default router;
