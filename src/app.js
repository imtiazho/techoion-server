import express from 'express';
import catalogRoutes from './routes/catalog.js';
import pcBuilderRoutes from './routes/pcBuilder.js';
import contentRoutes from './routes/content.js';
import newsletterRoutes from './routes/newsletter.js';
import checkoutRoutes from './routes/checkout.js';
import couponRoutes from './routes/coupons.js';
import sitemapRoutes from './routes/sitemap.js';
import reviewRoutes from './routes/reviews.js';
import StoreSettings from './models/StoreSettings.js';

const app = express();
app.use(express.json());
app.use('/api/v1', catalogRoutes);
app.use('/api/v1/products', reviewRoutes);
app.use('/api/v1/pc-builder', pcBuilderRoutes);
app.use('/api/v1', contentRoutes);
app.use('/api/v1/newsletter', newsletterRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/sitemap.xml', sitemapRoutes);
app.get('/api/v1/shipping', async (_request, response) => {
  const settings = await StoreSettings.findOne({ key: 'store' }).lean();
  if (!settings) return response.status(503).json({ error: 'Delivery settings are not configured.' });
  response.json({ data: { deliveryCharge: 0, method: 'cod' } });
});
app.get('/api/v1/health', (_request, response) => response.json({ status: 'ok' }));
app.use((_request, response) => response.status(404).json({ error: 'Route not found' }));
app.use((error, _request, response, _next) => {
  console.error(error.message);
  response.status(500).json({ error: 'Unable to complete the request' });
});

export default app;
