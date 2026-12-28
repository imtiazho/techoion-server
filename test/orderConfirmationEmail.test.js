import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderConfirmationTemplateParams, formatBdt } from '../src/services/orderConfirmationEmail.js';

test('order confirmation template params use saved order data and BDT amounts', () => {
  const params = buildOrderConfirmationTemplateParams({
    number: 'TC-123',
    status: 'pending',
    method: 'cod',
    contact: { name: 'Test Buyer', email: 'buyer@example.com', phone: '01000000000', address: 'Dhaka' },
    items: [{ title: 'Laptop', sku: 'NB-1', quantity: 2, unitPrice: 89900 }],
    subtotal: 179800,
    deliveryCharge: 0,
    couponDiscount: 5000,
    total: 174800
  });

  assert.deepEqual(params, {
    customer_name: 'Test Buyer',
    email: 'buyer@example.com',
    order_number: 'TC-123',
    order_status: 'pending',
    phone: '01000000000',
    address: 'Dhaka',
    subtotal: formatBdt(179800),
    delivery_charge: formatBdt(0),
    coupon_discount: formatBdt(5000),
    total: formatBdt(174800),
    payment_method: 'cod',
    items: [{ title: 'Laptop', sku: 'NB-1', quantity: 2, line_total: formatBdt(179800) }],
    items_text: `Laptop | SKU: NB-1 | Qty: 2 | ${formatBdt(179800)}`
  });
  assert.match(formatBdt(174800), /^৳/);
});
