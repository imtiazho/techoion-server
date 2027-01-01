import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEffectivePrice, effectiveSellingPrice, isFlashSaleActive } from '../src/services/productPricing.js';

const base = { regularPrice: 1000, sellingPrice: 900, flashSale: { enabled: true, discountPercent: 20 } };

test('uses the configured flash-sale percent when the sale is active', () => {
  assert.equal(effectiveSellingPrice(base, new Date('2027-02-01T12:00:00Z')), 800);
  assert.equal(applyEffectivePrice(base, new Date('2027-02-01T12:00:00Z')).flashSaleActive, true);
});

test('does not apply a sale outside its scheduled window', () => {
  const scheduled = { ...base, flashSale: { ...base.flashSale, startsAt: new Date('2027-02-02T00:00:00Z'), endsAt: new Date('2027-02-03T00:00:00Z') } };
  assert.equal(isFlashSaleActive(scheduled, new Date('2027-02-01T12:00:00Z')), false);
  assert.equal(effectiveSellingPrice(scheduled, new Date('2027-02-01T12:00:00Z')), 900);
  assert.equal(isFlashSaleActive(scheduled, new Date('2027-02-04T00:00:00Z')), false);
});

test('keeps the normal selling price when a flash sale is disabled', () => {
  assert.equal(effectiveSellingPrice({ ...base, flashSale: { enabled: false, discountPercent: 20 } }), 900);
});
