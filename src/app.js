import express from 'express';
import mongoose from 'mongoose';
import catalogRoutes from './routes/catalog.js';
import pcBuilderRoutes from './routes/pcBuilder.js';
import contentRoutes from './routes/content.js';
import newsletterRoutes from './routes/newsletter.js';
import checkoutRoutes from './routes/checkout.js';
import couponRoutes from './routes/coupons.js';
import sitemapRoutes from './routes/sitemap.js';
import reviewRoutes from './routes/reviews.js';
import StoreSettings from './models/StoreSettings.js';
import { connectDatabase } from './config/database.js';
import orderTrackingRoutes from './routes/orderTracking.js';
import adminRoutes from './routes/admin.js';
import { requireAdmin } from './middleware/adminAuth.js';

const app = express();
const allowedOrigins = process.env.CORS_ORIGIN?.split(',').map(origin => origin.trim()).filter(Boolean);
app.use((request, response, next) => {
  const origin = request.headers.origin;
  if (!allowedOrigins?.length) response.setHeader('Access-Control-Allow-Origin', '*');
  else if (origin && allowedOrigins.includes(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (request.method === 'OPTIONS') return response.sendStatus(204);
  next();
});
app.use(express.json());
app.get('/api/v1/health', (_request, response) => response.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.get('/api/v1/admin/me', requireAdmin, (request, response) => response.json({ data: request.admin }));
app.use('/api/v1/admin', requireAdmin);
app.use(async (_request, _response, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});
app.use('/api/v1', catalogRoutes);
app.use('/api/v1/products', reviewRoutes);
app.use('/api/v1/pc-builder', pcBuilderRoutes);
app.use('/api/v1', contentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/newsletter', newsletterRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/v1/order-tracking', orderTrackingRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/sitemap.xml', sitemapRoutes);
app.get('/api/v1/shipping', async (_request, response) => {
  const settings = await StoreSettings.findOne({ key: 'store' }).lean();
  if (!settings) return response.status(503).json({ error: 'Delivery settings are not configured.' });
  response.json({ data: { deliveryCharge: settings.deliveryCharge, method: 'cod' } });
});
app.use((_request, response) => response.status(404).json({ error: 'Route not found' }));
app.use((error, _request, response, _next) => {
  console.error(error.message);
  const status = error.status || (error.name === 'ValidationError' ? 400 : error.code === 11000 ? 409 : 500);
  response.status(status).json({ error: status === 500 ? 'Unable to complete the request' : error.message });
});

export default app;
