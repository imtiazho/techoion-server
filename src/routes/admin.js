import { Router } from 'express';
import mongoose from 'mongoose';
import { createHash, randomUUID } from 'node:crypto';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import StorefrontContent from '../models/StorefrontContent.js';
import TrackingLog from '../models/TrackingLog.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import Coupon from '../models/Coupon.js';
import Article from '../models/Article.js';
import Review from '../models/Review.js';
import Newsletter from '../models/Newsletter.js';
import StoreSettings from '../models/StoreSettings.js';
import { changeOrderStatus, recordCollection } from '../services/orders.js';

const router = Router();

async function audit(admin, action, entityType, entityId, summary, metadata) {
  await AdminAuditLog.create({ actorId: admin.id, actorEmail: admin.email, action, entityType, entityId: String(entityId || ''), summary, metadata });
}

router.get('/me', (request, response) => response.json({ data: request.admin }));

router.get('/dashboard', async (_request, response) => {
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6); weekStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [orders, products, recentOrders, settings, topProducts, recentActivity] = await Promise.all([
    Order.aggregate([{ $facet: {
      totals: [{ $group: { _id: null, count: { $sum: 1 }, acceptedValue: { $sum: { $cond: [{ $in: ['$status', ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']] }, '$total', 0] } }, paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$total', 0] } }, due: { $sum: { $cond: [{ $and: [{ $eq: ['$paymentStatus', 'pending'] }, { $eq: ['$status', 'delivered'] }] }, '$total', 0] } } } }],
      today: [{ $match: { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: { $cond: [{ $in: ['$status', ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']] }, '$total', 0] } } } }],
      week: [{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: { $cond: [{ $in: ['$status', ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']] }, '$total', 0] } } } }],
      month: [{ $match: { createdAt: { $gte: monthStart } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: { $cond: [{ $in: ['$status', ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']] }, '$total', 0] } } } }],
      knownMargin: [{ $match: { status: 'delivered' } }, { $unwind: '$items' }, { $match: { 'items.unitCost': { $type: 'number' } } }, { $group: { _id: null, orderLines: { $sum: 1 }, margin: { $sum: { $multiply: [{ $subtract: ['$items.unitPrice', '$items.unitCost'] }, '$items.quantity'] } } } }],
      statuses: [{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$total' } } }],
      daily: [{ $match: { createdAt: { $gte: weekStart }, status: { $in: ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered'] } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, orders: { $sum: 1 }, sales: { $sum: '$total' } } }, { $sort: { _id: 1 } }]
    } }]),
    Product.countDocuments(),
    Order.find().sort({ createdAt: -1 }).limit(8).select('number contact.name total status paymentStatus createdAt').lean(),
    StoreSettings.findOneAndUpdate({ key: 'store' }, { $setOnInsert: { deliveryCharge: 0, lowStockThreshold: 5 } }, { new: true, upsert: true }).lean(),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $unwind: '$items' }, { $group: { _id: '$items.product', title: { $first: '$items.title' }, units: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } } } }, { $sort: { units: -1 } }, { $limit: 5 }]),
    AdminAuditLog.find().sort({ createdAt: -1 }).limit(8).lean()
  ]);
  const summary = orders[0] || {};
  const lowStock = await Product.find({ active: true, stock: { $lte: settings.lowStockThreshold ?? 5 } }).sort({ stock: 1 }).limit(8).select('title sku stock').lean();
  response.json({ data: { products, totals: summary.totals?.[0] || { count: 0, acceptedValue: 0, paid: 0, due: 0 }, knownMargin: summary.knownMargin?.[0] || { orderLines: 0, margin: 0 }, today: summary.today?.[0] || { count: 0, amount: 0 }, week: summary.week?.[0] || { count: 0, amount: 0 }, month: summary.month?.[0] || { count: 0, amount: 0 }, statuses: summary.statuses || [], daily: summary.daily || [], recentOrders, lowStock, lowStockThreshold: settings.lowStockThreshold ?? 5, topProducts, recentActivity } });
});

router.get('/products', async (request, response) => {
  const page = Math.max(1, Number(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(request.query.limit) || 25));
  const search = String(request.query.q || '').trim().slice(0, 100);
  const filter = search ? { $or: [{ title: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { sku: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] } : {};
  const [items, total] = await Promise.all([Product.find(filter).populate('category', 'name slug').sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Product.countDocuments(filter)]);
  response.json({ data: { items, total, page, pages: Math.ceil(total / limit) } });
});

router.get('/exports/products.csv', async (_request, response) => {
  const items = await Product.find().populate('category', 'name').lean();
  response.type('text/csv').attachment('techorion-products.csv').send(csv(['SKU', 'Title', 'Brand', 'Category', 'Regular price', 'Selling price', 'Cost price', 'Stock', 'Published', 'Featured', 'Bestseller'], items.map(item => [item.sku, item.title, item.brand, item.category?.name, item.regularPrice, item.sellingPrice, item.costPrice, item.stock, item.active, item.featured, item.bestSeller])));
});

router.get('/exports/orders.csv', async (_request, response) => {
  const items = await Order.find().sort({ createdAt: -1 }).limit(10000).lean();
  response.type('text/csv').attachment('techoion-orders.csv').send(csv(['Order', 'Created', 'Customer', 'Phone', 'Status', 'Payment', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Items'], items.map(order => [order.number, order.createdAt?.toISOString(), order.contact?.name, order.contact?.phone, order.status, order.paymentStatus, order.subtotal, order.couponDiscount, order.deliveryCharge, order.total, (order.items || []).map(item => `${item.title} x${item.quantity}`).join('; ')])));
});

router.post('/uploads/signature', async (request, response) => {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env;
  if (!cloudName || !apiKey || !apiSecret) return response.status(503).json({ error: 'Image upload is not configured. Add Cloudinary credentials to the server environment.' });
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = request.body?.kind === 'banner' ? 'techoion/banners' : 'techoion/products';
  const signature = createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`).digest('hex');
  response.json({ data: { cloudName, apiKey, timestamp, folder, signature } });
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
  const before = await Product.findById(request.params.id).select('stock title').lean();
  if (!before) return response.status(404).json({ error: 'Product not found.' });
  const product = await Product.findByIdAndUpdate(request.params.id, { $set: data }, { new: true, runValidators: true }).populate('category', 'name slug');
  if (!product) return response.status(404).json({ error: 'Product not found.' });
  await audit(request.admin, Number.isFinite(data.stock) && before.stock !== data.stock ? 'inventory_adjusted' : 'product_updated', 'product', product._id, Number.isFinite(data.stock) && before.stock !== data.stock ? `Adjusted stock for ${product.title} from ${before.stock} to ${product.stock}.` : `Updated ${product.title}.`, Number.isFinite(data.stock) && before.stock !== data.stock ? { from: before.stock, to: product.stock } : undefined);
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

router.post('/orders/:number/acknowledge', async (request, response) => {
  const order = await changeOrderStatus(request.params.number, 'confirmed', { type: 'admin', id: request.admin.id, name: request.admin.name });
  await audit(request.admin, 'order_acknowledged', 'order', order.number, `Acknowledged order ${order.number}.`);
  response.json({ data: order });
});

router.put('/orders/:number/shipment', async (request, response) => {
  const order = await Order.findOne({ number: request.params.number });
  if (!order) return response.status(404).json({ error: 'Order not found.' });
  const shipment = { courier: String(request.body?.courier || '').trim().slice(0, 100), consignmentId: String(request.body?.consignmentId || '').trim().slice(0, 120), trackingUrl: String(request.body?.trackingUrl || '').trim().slice(0, 1000), updatedAt: new Date() };
  if (!shipment.courier && !shipment.consignmentId && !shipment.trackingUrl) return response.status(400).json({ error: 'Add a courier, consignment number, or tracking URL.' });
  if (shipment.trackingUrl) { try { if (!['https:', 'http:'].includes(new URL(shipment.trackingUrl).protocol)) throw new Error(); } catch { return response.status(400).json({ error: 'Tracking URL must be a valid HTTP or HTTPS URL.' }); } }
  order.shipment = shipment;
  await order.save();
  await TrackingLog.create({ order: order._id, orderNumber: order.number, sourceKey: 'shipment-' + randomUUID(), event: 'shipment_updated', status: order.status, title: 'Shipment details updated', message: `Courier details updated by ${request.admin.name}.`, visibility: 'internal', actorType: 'admin', actorId: request.admin.id, actorName: request.admin.name, metadata: shipment });
  await audit(request.admin, 'shipment_updated', 'order', order.number, `Updated shipment details for ${order.number}.`, shipment);
  response.json({ data: order });
});

router.post('/orders/:number/notes', async (request, response) => {
  const order = await Order.findOne({ number: request.params.number });
  const message = String(request.body?.message || '').trim();
  if (!order) return response.status(404).json({ error: 'Order not found.' });
  if (!message || message.length > 500) return response.status(400).json({ error: 'Enter an internal note up to 500 characters.' });
  const log = await TrackingLog.create({ order: order._id, orderNumber: order.number, sourceKey: 'admin-note-' + randomUUID(), event: 'admin_note', status: order.status, title: 'Internal admin note', message, visibility: 'internal', actorType: 'admin', actorId: request.admin.id, actorName: request.admin.name });
  await audit(request.admin, 'order_note_added', 'order', order.number, `Added an internal note to ${order.number}.`);
  response.status(201).json({ data: log });
});

router.get('/storefront', async (_request, response) => {
  const content = await StorefrontContent.findOne({ key: 'home' }).lean();
  response.json({ data: content || { key: 'home', banners: [], sections: [] } });
});

router.put('/storefront', async (request, response) => {
  const banners = Array.isArray(request.body?.banners) ? request.body.banners.slice(0, 12).map((banner, index) => ({ slot: ['main', 'rightTop', 'rightBottom'].includes(banner.slot) ? banner.slot : 'main', image: String(banner.image || '').trim().slice(0, 1000), alt: String(banner.alt || '').trim().slice(0, 180), link: safeDestination(banner.link), enabled: Boolean(banner.enabled), position: Number.isInteger(Number(banner.position)) ? Number(banner.position) : index, startsAt: banner.startsAt || null, endsAt: banner.endsAt || null })) : [];
  if (banners.some(banner => banner.startsAt && banner.endsAt && new Date(banner.endsAt) <= new Date(banner.startsAt))) return response.status(400).json({ error: 'Every banner end time must follow its start time.' });
  const sectionTypes = ['featured', 'bestSeller', 'newest', 'discount'];
  const sections = Array.isArray(request.body?.sections) ? request.body.sections.slice(0, 8).map((section, index) => ({ title: String(section.title || '').trim().slice(0, 100), subtitle: String(section.subtitle || '').trim().slice(0, 180), source: sectionTypes.includes(section.source) ? section.source : 'newest', enabled: Boolean(section.enabled), position: Number.isInteger(Number(section.position)) ? Number(section.position) : index, limit: Math.max(1, Math.min(24, Number(section.limit) || 6)), productSlugs: Array.isArray(section.productSlugs) ? [...new Set(section.productSlugs.map(slug => String(slug).trim()).filter(slug => /^[a-z0-9-]{1,180}$/i.test(slug)))].slice(0, 24) : [] })) : [];
  const content = await StorefrontContent.findOneAndUpdate({ key: 'home' }, { $set: { banners, sections } }, { new: true, upsert: true, runValidators: true });
  await audit(request.admin, 'storefront_updated', 'storefront', 'home', 'Updated home page banners and sections.');
  response.json({ data: content });
});

router.get('/categories', async (_request, response) => response.json({ data: await Category.find().sort({ position: 1, name: 1 }).lean() }));
router.post('/categories', async (request, response) => {
  const data = categoryInput(request.body);
  const category = await Category.create(data);
  await audit(request.admin, 'category_created', 'category', category._id, `Created category ${category.name}.`);
  response.status(201).json({ data: category });
});
router.patch('/categories/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid category ID.' });
  const category = await Category.findByIdAndUpdate(request.params.id, { $set: categoryInput(request.body, true) }, { new: true, runValidators: true });
  if (!category) return response.status(404).json({ error: 'Category not found.' });
  await audit(request.admin, 'category_updated', 'category', category._id, `Updated category ${category.name}.`);
  response.json({ data: category });
});
router.delete('/categories/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid category ID.' });
  const category = await Category.findByIdAndUpdate(request.params.id, { active: false }, { new: true });
  if (!category) return response.status(404).json({ error: 'Category not found.' });
  await audit(request.admin, 'category_archived', 'category', category._id, `Archived category ${category.name}.`);
  response.json({ data: category });
});

router.get('/coupons', async (_request, response) => response.json({ data: await Coupon.find().sort({ createdAt: -1 }).lean() }));
router.post('/coupons', async (request, response) => {
  const coupon = await Coupon.create(couponInput(request.body));
  await audit(request.admin, 'coupon_created', 'coupon', coupon._id, `Created coupon ${coupon.code}.`);
  response.status(201).json({ data: coupon });
});
router.patch('/coupons/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid coupon ID.' });
  const coupon = await Coupon.findByIdAndUpdate(request.params.id, { $set: couponInput(request.body, true) }, { new: true, runValidators: true });
  if (!coupon) return response.status(404).json({ error: 'Coupon not found.' });
  await audit(request.admin, 'coupon_updated', 'coupon', coupon._id, `Updated coupon ${coupon.code}.`);
  response.json({ data: coupon });
});

router.get('/articles', async (_request, response) => response.json({ data: await Article.find().sort({ updatedAt: -1 }).lean() }));
router.post('/articles', async (request, response) => {
  const article = await Article.create(articleInput(request.body));
  await audit(request.admin, 'article_created', 'article', article._id, `Created ${article.title}.`);
  response.status(201).json({ data: article });
});
router.patch('/articles/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid article ID.' });
  const article = await Article.findByIdAndUpdate(request.params.id, { $set: articleInput(request.body, true) }, { new: true, runValidators: true });
  if (!article) return response.status(404).json({ error: 'Article not found.' });
  await audit(request.admin, 'article_updated', 'article', article._id, `Updated ${article.title}.`);
  response.json({ data: article });
});

router.get('/reviews', async (_request, response) => response.json({ data: await Review.find().populate('product', 'title slug').sort({ createdAt: -1 }).limit(500).lean() }));
router.patch('/reviews/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: 'Invalid review ID.' });
  const review = await Review.findByIdAndUpdate(request.params.id, { visible: Boolean(request.body?.visible) }, { new: true });
  if (!review) return response.status(404).json({ error: 'Review not found.' });
  await audit(request.admin, review.visible ? 'review_published' : 'review_hidden', 'review', review._id, `${review.visible ? 'Published' : 'Hidden'} review for ${review.reviewerName}.`);
  response.json({ data: review });
});
router.get('/newsletter', async (_request, response) => response.json({ data: await Newsletter.find().sort({ subscribedAt: -1 }).limit(1000).lean() }));
router.get('/settings', async (_request, response) => response.json({ data: await StoreSettings.findOneAndUpdate({ key: 'store' }, { $setOnInsert: { deliveryCharge: 0, lowStockThreshold: 5 } }, { new: true, upsert: true }) }));
router.put('/settings', async (request, response) => {
  const deliveryCharge = Number(request.body?.deliveryCharge);
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) return response.status(400).json({ error: 'Delivery charge must be zero or higher.' });
  const lowStockThreshold = request.body?.lowStockThreshold === undefined ? undefined : Number(request.body.lowStockThreshold);
  if (lowStockThreshold !== undefined && (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0)) return response.status(400).json({ error: 'Low-stock threshold must be a whole number of zero or higher.' });
  const fields = { deliveryCharge }; if (lowStockThreshold !== undefined) fields.lowStockThreshold = lowStockThreshold;
  const settings = await StoreSettings.findOneAndUpdate({ key: 'store' }, fields, { new: true, upsert: true, runValidators: true });
  await audit(request.admin, 'store_settings_updated', 'settings', settings._id, 'Updated delivery charge and stock alert threshold.', fields);
  response.json({ data: settings });
});
router.get('/activity', async (_request, response) => response.json({ data: await AdminAuditLog.find().sort({ createdAt: -1 }).limit(100).lean() }));

function productInput(body = {}, partial = false) {
  const allowed = ['title', 'slug', 'sku', 'brand', 'category', 'images', 'regularPrice', 'sellingPrice', 'costPrice', 'stock', 'componentType', 'warranty', 'description', 'highlights', 'specifications', 'featured', 'bestSeller', 'flashSale', 'active'];
  const input = Object.fromEntries(allowed.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
  for (const key of ['images', 'highlights']) if (Object.hasOwn(input, key) && !Array.isArray(input[key])) throw Object.assign(new Error(`${key} must be a list.`), { status: 400 });
  if (input.flashSale?.enabled && (!Number.isFinite(Number(input.flashSale.discountPercent)) || Number(input.flashSale.discountPercent) < 1 || Number(input.flashSale.discountPercent) > 90 || input.flashSale.startsAt && input.flashSale.endsAt && new Date(input.flashSale.endsAt) <= new Date(input.flashSale.startsAt))) throw Object.assign(new Error('Flash sale discount must be 1–90% and its end time must follow its start time.'), { status: 400 });
  if (!partial && allowed.some(key => !Object.hasOwn(input, key)) && ['title', 'slug', 'sku', 'brand', 'category', 'regularPrice', 'sellingPrice', 'stock'].some(key => !Object.hasOwn(input, key))) throw Object.assign(new Error('Fill in all required product fields.'), { status: 400 });
  return input;
}

function categoryInput(body = {}, partial = false) {
  const keys = ['name', 'slug', 'parent', 'icon', 'position', 'attributes', 'active'];
  const input = Object.fromEntries(keys.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
  if (!partial && (!input.name || !input.slug)) throw Object.assign(new Error('Category name and slug are required.'), { status: 400 });
  return input;
}
function couponInput(body = {}, partial = false) {
  const keys = ['code', 'type', 'value', 'minimumSubtotal', 'startsAt', 'endsAt', 'maximumUses', 'active'];
  const input = Object.fromEntries(keys.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
  if (input.code) input.code = String(input.code).trim().toUpperCase();
  if (!partial && (!input.code || !['percent', 'fixed'].includes(input.type) || !Number.isFinite(Number(input.value)) || Number(input.value) <= 0 || input.type === 'percent' && Number(input.value) > 100)) throw Object.assign(new Error('Coupon code, type, and a valid positive value are required (percent coupons can be at most 100%).'), { status: 400 });
  if (input.startsAt && input.endsAt && new Date(input.endsAt) <= new Date(input.startsAt)) throw Object.assign(new Error('Coupon end time must follow its start time.'), { status: 400 });
  return input;
}
function articleInput(body = {}, partial = false) {
  const keys = ['title', 'slug', 'summary', 'coverImage', 'body', 'kind', 'published'];
  const input = Object.fromEntries(keys.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
  if (!partial && (!input.title || !input.slug || !input.body || !['blog', 'page'].includes(input.kind))) throw Object.assign(new Error('Title, slug, body, and article kind are required.'), { status: 400 });
  if (Object.hasOwn(input, 'published')) input.publishedAt = input.published ? new Date() : null;
  return input;
}
function csv(headers, rows) {
  const cell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return [headers, ...rows].map(row => row.map(cell).join(',')).join('\r\n');
}
function safeDestination(value) {
  const link = String(value || '/products').trim().slice(0, 500);
  if (link.startsWith('/') && !link.startsWith('//')) return link;
  try { const url = new URL(link); return ['https:', 'http:'].includes(url.protocol) ? url.toString() : '/products'; } catch { return '/products'; }
}

export default router;
