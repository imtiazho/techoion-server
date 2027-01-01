import { Router } from 'express';
import Product from '../models/Product.js';
import CompatibilityRule from '../models/CompatibilityRule.js';
import { evaluateCompatibility } from '../services/compatibility.js';
import { applyEffectivePrice, effectiveSellingPrice } from '../services/productPricing.js';

const router = Router();
router.get('/parts', async (_request, response) => {
  const parts = await Product.find({ active: true, componentType: { $in: ['cpu', 'motherboard', 'memory', 'gpu', 'storage', 'psu', 'case', 'cooler'] } }).sort({ title: 1 }).lean();
  response.json({ data: parts.map(part => applyEffectivePrice(part)) });
});
router.post('/check', async (request, response) => {
  const slugs = request.body?.slugs;
  if (!Array.isArray(slugs) || slugs.length > 8 || !slugs.every(slug => typeof slug === 'string' && slug.length <= 120)) {
    return response.status(400).json({ error: 'Provide up to eight product slugs.' });
  }
  const parts = await Product.find({ slug: { $in: slugs }, active: true }).lean();
  if (parts.length !== new Set(slugs).size) return response.status(404).json({ error: 'A selected part is unavailable.' });
  const rules = await CompatibilityRule.find({ active: true }).lean();
  response.json({ data: { issues: evaluateCompatibility(parts, rules), total: parts.reduce((sum, part) => sum + effectiveSellingPrice(part), 0) } });
});
export default router;
