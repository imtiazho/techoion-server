import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import emailjs from '@emailjs/nodejs';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import Order from '../src/models/Order.js';
import StoreSettings from '../src/models/StoreSettings.js';
import Coupon from '../src/models/Coupon.js';
import EmailOtp from '../src/models/EmailOtp.js';
import { hashVerificationToken } from '../src/services/otpSecurity.js';
import { changeOrderStatus, expireReservations, recordCollection } from '../src/services/orders.js';

process.env.OTP_HASH_SECRET ||= 'test-only-otp-hash-secret';

test('COD orders reserve stock and send one tracked order confirmation', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const dbName = 'techorion_test_' + randomUUID().replaceAll('-', '');
  const emailKeys = ['EMAILJS_SERVICE_ID', 'EMAILJS_ORDER_TEMPLATE_ID', 'EMAILJS_PUBLIC_KEY', 'EMAILJS_PRIVATE_KEY'];
  const originalEmailConfig = Object.fromEntries(emailKeys.map(key => [key, process.env[key]]));
  for (const key of emailKeys) process.env[key] = `test-${key.toLowerCase()}`;
  const emailCalls = [];
  t.mock.method(emailjs, 'send', async (...args) => {
    emailCalls.push(args);
    if (emailCalls.length === 2) {
      const error = new Error('mock delivery failure');
      error.status = 403;
      throw error;
    }
    return { status: 200, text: 'OK' };
  });
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName });
  try {
    await Promise.all([Order.init(), Product.init(), Category.init(), EmailOtp.init()]);
    const category = await Category.create({ name: 'Laptop', slug: 'laptop' });
    await Product.create({ title: 'Test laptop', slug: 'test-laptop', sku: 'TEST-1', brand: 'Test', category: category._id, regularPrice: 12000, sellingPrice: 10000, stock: 4, active: true });
    await StoreSettings.create({ key: 'store', deliveryCharge: 80 });
    const contact = { name: 'Example Customer', email: 'customer@example.com', phone: '01000000000', district: 'Dhaka', thana: 'Dhanmondi', area: 'Road 8', streetAddress: 'House 12' };
    const payload = async () => {
      const checkoutSessionId = randomUUID();
      const verificationToken = randomUUID() + randomUUID();
      await EmailOtp.create({ email: contact.email, name: contact.name, checkoutSessionId, otpHash: null, expiresAt: new Date(Date.now() + 300_000), attempts: 0, verified: true, lastSentAt: new Date(), verificationTokenHash: hashVerificationToken(verificationToken), verificationTokenExpiresAt: new Date(Date.now() + 900_000), cleanupAt: new Date(Date.now() + 3_600_000) });
      return { requestId: randomUUID(), checkoutSessionId, verificationToken, contact, items: [{ slug: 'test-laptop', quantity: 1 }] };
    };
    const first = await payload();
    const created = await request(app).post('/api/v1/checkout').send(first).expect(201);
    assert.equal(created.body.data.total, 10000);
    assert.equal(created.body.data.confirmationEmail, 'sent');
    assert.equal(emailCalls.length, 1);
    const savedOrder = await Order.findOne({ number: created.body.data.number }).lean();
    assert.equal(savedOrder.notifications.orderConfirmation.status, 'sent');
    const repeated = await request(app).post('/api/v1/checkout').send(first).expect(201);
    assert.equal(repeated.body.data.number, created.body.data.number);
    assert.equal(emailCalls.length, 1);

    const unverifiedId = randomUUID();
    await EmailOtp.create({ email: contact.email, name: contact.name, checkoutSessionId: unverifiedId, otpHash: 'not-a-token', expiresAt: new Date(Date.now() + 300_000), attempts: 0, verified: false, lastSentAt: new Date(), cleanupAt: new Date(Date.now() + 3_600_000) });
    const unverified = { requestId: randomUUID(), checkoutSessionId: unverifiedId, verificationToken: randomUUID() + randomUUID(), contact, items: [{ slug: 'test-laptop', quantity: 1 }] };
    await request(app).post('/api/v1/checkout').send(unverified).expect(403);
    assert.equal(emailCalls.length, 1);

    const emailFailurePayload = await payload();
    const emailFailureOrder = await request(app).post('/api/v1/checkout').send(emailFailurePayload).expect(201);
    assert.equal(emailFailureOrder.body.data.confirmationEmail, 'failed');
    assert.ok(await Order.findOne({ number: emailFailureOrder.body.data.number }));

    const [attemptA, attemptB] = await Promise.all([payload(), payload()]);
    const attempts = await Promise.all([request(app).post('/api/v1/checkout').send(attemptA), request(app).post('/api/v1/checkout').send(attemptB)]);
    assert.deepEqual(attempts.map(response => response.status).sort(), [201, 201]);
    assert.equal((await Product.findOne({ slug: 'test-laptop' })).stock, 0);
    const number = created.body.data.number;
    for (const status of ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']) await changeOrderStatus(number, status);
    assert.equal((await Order.findOne({ number })).paymentStatus, 'pending');
    await recordCollection(number, { amount: 10000, collectedBy: 'Test staff' });
    assert.equal((await Order.findOne({ number })).paymentStatus, 'paid');
    await Order.updateOne({ status: 'pending' }, { $set: { 'reservation.expiresAt': new Date(0) } });
    await expireReservations();
    const product = await Product.findOne({ slug: 'test-laptop' });
    assert.equal(product.stock, 3);
    assert.equal(product.reserved, 0);
    await Coupon.create({ code: 'TEST10', type: 'percent', value: 10, active: true });
    const quote = await request(app).post('/api/v1/coupons/quote').send({ code: 'TEST10', items: first.items }).expect(200);
    assert.equal(quote.body.data.discount, 1000);
    const discountedPayload = await payload();
    const discounted = await request(app).post('/api/v1/checkout').send({ ...discountedPayload, couponCode: 'TEST10' }).expect(201);
    assert.equal(discounted.body.data.total, 9000);
    assert.equal((await Coupon.findOne({ code: 'TEST10' })).uses, 1);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    for (const key of emailKeys) {
      if (originalEmailConfig[key] === undefined) delete process.env[key];
      else process.env[key] = originalEmailConfig[key];
    }
  }
});
