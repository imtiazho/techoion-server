export function isFlashSaleActive(product, now = new Date()) {
  const sale = product.flashSale;
  return Boolean(sale?.enabled && sale.discountPercent >= 1 && sale.discountPercent <= 90 && (!sale.startsAt || new Date(sale.startsAt) <= now) && (!sale.endsAt || new Date(sale.endsAt) > now));
}

export function effectiveSellingPrice(product, now = new Date()) {
  if (!isFlashSaleActive(product, now)) return Number(product.sellingPrice || 0);
  return Math.round(Number(product.regularPrice) * (1 - Number(product.flashSale.discountPercent) / 100));
}

export function applyEffectivePrice(product, now = new Date()) {
  const value = typeof product.toObject === 'function' ? product.toObject() : { ...product };
  value.sellingPrice = effectiveSellingPrice(value, now);
  value.flashSaleActive = isFlashSaleActive(value, now);
  return value;
}
