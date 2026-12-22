import { Router } from 'express';
import { findProduct, listBrands, listCategories, listProducts } from '../services/catalog.js';

const router = Router();

router.get('/brands', async (_request, response) => {
  response.json({ data: await listBrands() });
});

router.get('/categories', async (_request, response) => {
  response.json({ data: await listCategories() });
});
router.get('/products', async (request, response) => {
  response.json({ data: await listProducts(request.query) });
});
router.get('/products/:slug', async (request, response) => {
  const product = await findProduct(request.params.slug);
  if (!product) return response.status(404).json({ error: 'Product not found' });
  response.json({ data: product });
});

export default router;
