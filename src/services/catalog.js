import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { applyEffectivePrice } from './productPricing.js';

const sorts = {
  newest: { createdAt: -1 },
  price_asc: { sellingPrice: 1 },
  price_desc: { sellingPrice: -1 },
  popular: { bestSeller: -1, createdAt: -1 }
};

export async function listCategories() {
  return Category.find({ active: true }).sort({ position: 1, name: 1 }).lean();
}

export async function listProducts(query = {}) {
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const limit = Math.min(48, Math.max(1, Math.floor(Number(query.limit) || 12)));
  const filter = { active: true };
  let category;
  if (typeof query.category === 'string' && query.category) {
    category = await Category.findOne({ slug: query.category, active: true }).lean();
    if (!category) return { items: [], total: 0, page, pages: 0 };
    const categories = await Category.find({ active: true }).select('_id parent').lean();
    const ids = [category._id];
    for (let index = 0; index < ids.length; index++) {
      for (const child of categories) {
        if (String(child.parent) === String(ids[index]) && !ids.some(id => String(id) === String(child._id))) ids.push(child._id);
      }
    }
    filter.category = { $in: ids };
  }
  if (category && typeof query.spec === 'string') {
    let chosen;
    try { chosen = JSON.parse(query.spec); } catch { chosen = {}; }
    for (const attribute of category.attributes || []) {
      const value = chosen?.[attribute.key];
      if (typeof value === 'string' && value && /^[a-zA-Z0-9 _-]+$/.test(attribute.key)) {
        filter['specifications.' + attribute.key] = value;
      }
    }
  }
  if (typeof query.brand === 'string' && query.brand) filter.brand = query.brand;
  if (typeof query.slugs === 'string' && query.slugs.trim()) {
    const slugs = [...new Set(query.slugs.split(',').map(value => value.trim()).filter(value => /^[a-z0-9-]{1,180}$/i.test(value)))].slice(0, 24);
    if (slugs.length) filter.slug = { $in: slugs };
  }
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.featured === 'true') filter.featured = true;
  if (query.bestSeller === 'true') filter.bestSeller = true;
  if (query.discount === 'true') {
    const now = new Date();
    filter.$and = [...(filter.$and || []), { $or: [
      { $expr: { $lt: ['$sellingPrice', '$regularPrice'] } },
      { $and: [{ 'flashSale.enabled': true }, { $or: [{ 'flashSale.startsAt': { $exists: false } }, { 'flashSale.startsAt': null }, { 'flashSale.startsAt': { $lte: now } }] }, { $or: [{ 'flashSale.endsAt': { $exists: false } }, { 'flashSale.endsAt': null }, { 'flashSale.endsAt': { $gt: now } }] }] }
    ] }];
  }
  const min = Number(query.minPrice);
  const max = Number(query.maxPrice);
  if (query.minPrice !== undefined && Number.isFinite(min) && min >= 0) filter.sellingPrice = { $gte: min };
  if (query.maxPrice !== undefined && Number.isFinite(max) && max >= 0) filter.sellingPrice = { ...filter.sellingPrice, $lte: max };
  if (typeof query.q === 'string' && query.q.trim()) {
    const term = query.q.trim().slice(0, 120);
    const exactSku = await Product.findOne({ sku: term.toUpperCase(), active: true }).select('_id').lean();
    if (exactSku) filter._id = exactSku._id;
    else filter.$text = { $search: term };
  }
  if (query.sort === 'discount') {
    const [items, total] = await Promise.all([
      Product.aggregate([
        { $match: filter },
        { $addFields: { discountRate: { $cond: [
          { $gt: ['$regularPrice', 0] },
          { $subtract: [1, { $divide: ['$sellingPrice', '$regularPrice'] }] }, 0
        ] } } },
        { $sort: { discountRate: -1, _id: 1 } },
        { $skip: (page - 1) * limit }, { $limit: limit }
      ]),
      Product.countDocuments(filter)
    ]);
    await Product.populate(items, { path: 'category', select: 'name slug' });
    return { items: items.map(item => applyEffectivePrice(item)), total, page, pages: Math.ceil(total / limit) };
  }
  if (filter.$text && !query.sort) {
    const [items, total] = await Promise.all([
      Product.find(filter).select({ score: { $meta: 'textScore' } })
        .populate('category', 'name slug').sort({ score: { $meta: 'textScore' } })
        .skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter)
    ]);
    return { items: items.map(item => applyEffectivePrice(item)), total, page, pages: Math.ceil(total / limit) };
  }
  const sort = Object.hasOwn(sorts, query.sort) ? sorts[query.sort] : sorts.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter)
  ]);
  return { items: items.map(item => applyEffectivePrice(item)), total, page, pages: Math.ceil(total / limit) };
}

export async function findProduct(slug) {
  const product = await Product.findOne({ slug, active: true }).populate('category', 'name slug').lean();
  return product ? applyEffectivePrice(product) : null;
}

export async function listBrands() {
  return Product.distinct('brand', { active: true });
}
