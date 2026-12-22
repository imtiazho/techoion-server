import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import Order from '../src/models/Order.js';
import StoreSettings from '../src/models/StoreSettings.js';
import Coupon from '../src/models/Coupon.js';
import { changeOrderStatus, expireReservations, recordCollection } from '../src/services/orders.js';

test('COD orders reserve, release and consume stock', { skip: !process.env.TEST_MONGODB_URI }, async () => {
  const dbName = 'techorion_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName });
  try {
    await Promise.all([Order.init(), Product.init(), Category.init()]);
    const category = await Category.create({ name: 'Laptop', slug: 'laptop' });
    await Product.create({ title: 'Test laptop', slug: 'test-laptop', sku: 'TEST-1', brand: 'Test', category: category._id, regularPrice: 12000, sellingPrice: 10000, stock: 2, active: true });
    await StoreSettings.create({ key: 'store', deliveryCharge: 80 });
    const contact = { name: 'Example Customer', phone: '01000000000', address: 'Example Road', city: 'Dhaka' };
    const payload = () => ({ requestId: randomUUID(), contact, items: [{ slug: 'test-laptop', quantity: 1 }] });
    const first = payload();
    const created = await request(app).post('/api/v1/checkout').send(first).expect(201);
    assert.equal(created.body.data.total, 10080);
    const repeated = await request(app).post('/api/v1/checkout').send(first).expect(201);
    assert.equal(repeated.body.data.number, created.body.data.number);
    const attempts = await Promise.all([request(app).post('/api/v1/checkout').send(payload()), request(app).post('/api/v1/checkout').send(payload())]);
    assert.deepEqual(attempts.map(response => response.status).sort(), [201, 409]);
    assert.equal((await Product.findOne({ slug: 'test-laptop' })).stock, 0);
    const number = created.body.data.number;
    for (const status of ['confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered']) await changeOrderStatus(number, status);
    assert.equal((await Order.findOne({ number })).paymentStatus, 'pending');
    await recordCollection(number, { amount: 10080, collectedBy: 'Test staff' });
    assert.equal((await Order.findOne({ number })).paymentStatus, 'paid');
    await Order.updateOne({ status: 'pending' }, { $set: { 'reservation.expiresAt': new Date(0) } });
    await expireReservations();
    const product = await Product.findOne({ slug: 'test-laptop' });
    assert.equal(product.stock, 1);
    assert.equal(product.reserved, 0);
    await Coupon.create({ code: 'TEST10', type: 'percent', value: 10, active: true });
    const quote = await request(app).post('/api/v1/coupons/quote').send({ code: 'TEST10', items: first.items }).expect(200);
    assert.equal(quote.body.data.discount, 1000);
    const discounted = await request(app).post('/api/v1/checkout').send({ ...payload(), couponCode: 'TEST10' }).expect(201);
    assert.equal(discounted.body.data.total, 9080);
    assert.equal((await Coupon.findOne({ code: 'TEST10' })).uses, 1);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
