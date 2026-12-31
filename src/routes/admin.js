import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import StorefrontContent from '../models/StorefrontContent.js';
import TrackingLog from '../models/TrackingLog.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { requireAdmin } from '../middleware/adminAuth.js';
import { changeOrderStatus, recordCollection } from '../services/orders.js';

const router = Router();
router.use(requireAdmin);

async function audit(admin, action, entityType, entityId, summary, metadata) {
  await AdminAuditLog.create({ actorId: admin.id, actorEmail: admin.email, action, entityType, entityId: String(entityId || ''), summary, metadata });
}

router.get('/me', (request, response) => response.json({ data: request.admin }));

router.get('/dashboard', async (_request, response) => {
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6); weekStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [orders, products, recentOrders, lowStock, topProducts, recentActivity] = await Promise.all([
    Order.aggregate([{ $facet: {
      totals: [{ $group: { _id: null, count: { $sum: 1 }, gross: { $sum: '$total' }, paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$total', 0] } }, due: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, '$total', 0] } } } }],
      today: [{ $match: { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$total' } } }],
      week: [{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$total' } } }],
      month: [{ $match: { createdAt: { $gte: monthStart } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$total' } } }],
      statuses: [{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$total' } } }],
      daily: [{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, orders: { $sum: 1 }, sales: { $sum: '$total' } } }, { $sort: { _id: 1 } }]
    } }]),
    Product.countDocuments(),
    Order.find().sort({ createdAt: -1 }).limit(8).select('number contact.name total status paymentStatus createdAt').lean(),
    Product.find({ active: true, stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('title sku stock').lean(),
    Order.aggregate([{ $match: { status: { $in: ['delivered', 'shipped', 'ready_to_ship'] } } }, { $unwind: '$items' }, { $group: { _id: '$items.product', title: { $first: '$items.title' }, units: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } } } }, { $sort: { units: -1 } }, { $limit: 5 }]),
    AdminAuditLog.find().sort({ createdAt: -1 }).limit(8).lean()
  ]);
  const summary = orders[0] || {};
  response.json({ data: { products, totals: summary.totals?.[0] || { count: 0, gross: 0, paid: 0, due: 0 }, today: summary.today?.[0] || { count: 0, amount: 0 }, week: summary.week?.[0] || { count: 0, amount: 0 }, month: summary.month?.[0] || { count: 0, amount: 0 }, statuses: summary.statuses || [], daily: summary.daily || [], recentOrders, lowStock, topProducts, recentActivity } });
});

router.get('/products', async (request, response) => {
  const page = Math.max(1, Number(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(request.query.limit) || 25));
  const search = String(request.query.q || '').trim().slice(0, 100);
  const filter = search ? { $or: [{ title: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { sku: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] } : {};
  const [items, total] = await Promise.all([Product.find(filter).populate('category', 'name slug').sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Product.countDocuments(filter)]);
  response.json({ data: { items, total, page, pages: Math.ceil(total / limit) } });
});

router.post('/products', async (request, response) => {
  const data = productInput(request.body);
  const product = await Product.create(data);
  await audit(request.admin, 'product_created', 'product', product._id, `Created ${product.title}.`);
  response.status(201).json({ data: product });
});

router.patch('/products/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid product ID.' });
  const data = productInput(request.body, true);
  const product = await Product.findByIdAndUpdate(request.params.id, { $set: data }, { new: true, runValidators: true }).populate('category', 'name slug');
  if (!product) return response.status(404).json({ error: 'Product not found.' });
  await audit(request.admin, 'product_updated', 'product', product._id, `Updated ${product.title}.`);
  response.json({ data: product });
});

router.delete('/products/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid product ID.' });
  const product = await Product.findByIdAndUpdate(request.params.id, { active: false }, { new: true });
  if (!product) return response.status(404).json({ error: 'Product not found.' });
  await audit(request.admin, 'product_archived', 'product', product._id, `Archived ${product.title}.`);
  response.json({ data: product });
});

router.get('/orders', async (request, response) => {
  const page = Math.max(1, Number(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(request.query.limit) || 25));
  const filter = {};
  if (request.query.status) filter.status = request.query.status;
  if (request.query.paymentStatus) filter.paymentStatus = request.query.paymentStatus;
  if (request.query.q) {
    const q = String(request.query.q).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ number: new RegExp(q, 'i') }, { 'contact.name': new RegExp(q, 'i') }, { 'contact.phone': new RegExp(q, 'i') }];
  }
  const [items, total] = await Promise.all([Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Order.countDocuments(filter)]);
  response.json({ data: { items, total, page, pages: Math.ceil(total / limit) } });
});

router.get('/orders/:number', async (request, response) => {
  const order = await Order.findOne({ number: request.params.number }).lean();
  if (!order) return response.status(404).json({ error: 'Order not found.' });
  const logs = await TrackingLog.find({ order: order._id }).sort({ createdAt: -1 }).lean();
  response.json({ data: { ...order, logs } });
});

router.patch('/orders/:number/status', async (request, response) => {
  const order = await changeOrderStatus(request.params.number, request.body?.status, { type: 'admin', id: request.admin.id, name: request.admin.name });
  await audit(request.admin, 'order_status_changed', 'order', order.number, `Changed ${order.number} to ${order.status}.`, { status: order.status });
  response.json({ data: order });
});

router.post('/orders/:number/collect-cod', async (request, response) => {
  const order = await recordCollection(request.params.number, { amount: Number(request.body?.amount), collectedBy: request.admin.name }, { type: 'admin', id: request.admin.id, name: request.admin.name });
  await audit(request.admin, 'cod_collected', 'order', order.number, `Recorded COD collection for ${order.number}.`, { amount: order.codCollection?.amount });
  response.json({ data: order });
});

router.get('/storefront', async (_request, response) => {
  const content = await StorefrontContent.findOne({ key: 'home' }).lean();
  response.json({ data: content || { key: 'home', banners: [], sections: [] } });
});

router.put('/storefront', async (request, response) => {
  const banners = Array.isArray(request.body?.banners) ? request.body.banners.slice(0, 12).map((banner, index) => ({ slot: ['main', 'rightTop', 'rightBottom'].includes(banner.slot) ? banner.slot : 'main', image: String(banner.image || '').trim().slice(0, 1000), alt: String(banner.alt || '').trim().slice(0, 180), link: String(banner.link || '/products').trim().slice(0, 500), enabled: Boolean(banner.enabled), position: Number.isInteger(Number(banner.position)) ? Number(banner.position) : index })) : [];
  const sectionTypes = ['featured', 'bestSeller', 'newest', 'discount'];
  const sections = Array.isArray(request.body?.sections) ? request.body.sections.slice(0, 8).map((section, index) => ({ title: String(section.title || '').trim().slice(0, 100), subtitle: String(section.subtitle || '').trim().slice(0, 180), source: sectionTypes.includes(section.source) ? section.source : 'newest', enabled: Boolean(section.enabled), position: Number.isInteger(Number(section.position)) ? Number(section.position) : index })) : [];
  const content = await StorefrontContent.findOneAndUpdate({ key: 'home' }, { $set: { banners, sections } }, { new: true, upsert: true, runValidators: true });
  await audit(request.admin, 'storefront_updated', 'storefront', 'home', 'Updated home page banners and sections.');
  response.json({ data: content });
});

router.get('/categories', async (_request, response) => response.json({ data: await Category.find().sort({ position: 1, name: 1 }).lean() }));
router.get('/activity', async (_request, response) => response.json({ data: await AdminAuditLog.find().sort({ createdAt: -1 }).limit(100).lean() }));

function productInput(body = {}, partial = false) {
  const allowed = ['title', 'slug', 'sku', 'brand', 'category', 'images', 'regularPrice', 'sellingPrice', 'stock', 'componentType', 'warranty', 'description', 'highlights', 'specifications', 'featured', 'bestSeller', 'flashSale', 'active'];
  const input = Object.fromEntries(allowed.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
  for (const key of ['images', 'highlights']) if (Object.hasOwn(input, key) && !Array.isArray(input[key])) throw Object.assign(new Error(`${key} must be a list.`), { status: 400 });
  if (input.flashSale?.enabled && (!Number.isFinite(Number(input.flashSale.discountPercent)) || Number(input.flashSale.discountPercent) < 1 || Number(input.flashSale.discountPercent) > 90 || input.flashSale.startsAt && input.flashSale.endsAt && new Date(input.flashSale.endsAt) <= new Date(input.flashSale.startsAt))) throw Object.assign(new Error('Flash sale discount must be 1–90% and its end time must follow its start time.'), { status: 400 });
  if (!partial && allowed.some(key => !Object.hasOwn(input, key)) && ['title', 'slug', 'sku', 'brand', 'category', 'regularPrice', 'sellingPrice', 'stock'].some(key => !Object.hasOwn(input, key))) throw Object.assign(new Error('Fill in all required product fields.'), { status: 400 });
  return input;
}

export default router;
