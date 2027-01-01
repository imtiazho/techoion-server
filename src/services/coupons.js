import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';
import { effectiveSellingPrice } from './productPricing.js';

export function calculateDiscount(coupon, subtotal, now = new Date()) {
  if (!coupon || !coupon.active || (coupon.startsAt && coupon.startsAt > now) ||
      (coupon.endsAt && coupon.endsAt <= now) || (coupon.maximumUses != null && coupon.uses >= coupon.maximumUses) ||
      subtotal < coupon.minimumSubtotal) return null;
  const amount = coupon.type === 'percent' ? subtotal * Math.min(coupon.value, 100) / 100 : coupon.value;
  return Math.min(subtotal, Math.round(amount * 100) / 100);
}

export async function quoteCoupon(code, items, session) {
  if (typeof code !== 'string' || !code.trim() || !Array.isArray(items) || !items.length || items.length > 50) return null;
  if (items.some(item => typeof item?.slug !== 'string' || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100)) return null;
  const products = await Product.find({ slug: { $in: items.map(item => item.slug) }, active: true }).session(session || null).lean();
  const bySlug = new Map(products.map(product => [product.slug, product]));
  if (items.some(item => !bySlug.has(item.slug))) return null;
  const subtotal = items.reduce((sum, item) => sum + effectiveSellingPrice(bySlug.get(item.slug)) * item.quantity, 0);
  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() }).session(session || null);
  const discount = calculateDiscount(coupon, subtotal);
  return discount == null ? null : { coupon, subtotal, discount };
}
