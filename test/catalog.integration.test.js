import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import CompatibilityRule from '../src/models/CompatibilityRule.js';

test('catalog and builder API with MongoDB', { skip: !process.env.TEST_MONGODB_URI }, async () => {
  const dbName = 'techorion_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName });
  try {
    await Promise.all([Category.init(), Product.init(), CompatibilityRule.init()]);
    const category = await Category.create({ name: 'Components', slug: 'components', attributes: [{ key: 'Socket', label: 'Socket', type: 'select', options: ['AM5', 'LGA1700'] }] });
    await Product.create([
      { title: 'Processor A', slug: 'processor-a', sku: 'CPU-A', brand: 'Atlas', category: category._id, regularPrice: 12000, sellingPrice: 10000, stock: 4, active: true, componentType: 'cpu', specifications: { Socket: 'AM5' } },
      { title: 'Board B', slug: 'board-b', sku: 'BOARD-B', brand: 'Atlas', category: category._id, regularPrice: 9000, sellingPrice: 9000, stock: 3, active: true, componentType: 'motherboard', specifications: { Socket: 'LGA1700' } },
      { title: 'Hidden part', slug: 'hidden-part', sku: 'HIDDEN', brand: 'Atlas', category: category._id, regularPrice: 1000, sellingPrice: 1000, stock: 1, active: false }
    ]);
    await CompatibilityRule.create({ leftType: 'cpu', rightType: 'motherboard', leftKey: 'Socket', rightKey: 'Socket', label: 'Sockets must match.' });
    const listing = await request(app).get('/api/v1/products').query({ category: 'components', sort: 'price_asc' }).expect(200);
    assert.equal(listing.body.data.total, 2);
    assert.equal(listing.body.data.items[0].slug, 'board-b');
    const discounted = await request(app).get('/api/v1/products').query({ discount: 'true' }).expect(200);
    assert.equal(discounted.body.data.total, 1);
    const search = await request(app).get('/api/v1/products').query({ q: 'Processor' }).expect(200);
    assert.equal(search.body.data.items[0].slug, 'processor-a');
    const skuSearch = await request(app).get('/api/v1/products').query({ q: 'CPU-A' }).expect(200);
    assert.equal(skuSearch.body.data.items[0].slug, 'processor-a');
    const filtered = await request(app).get('/api/v1/products').query({ category: 'components', spec: JSON.stringify({ Socket: 'AM5' }) }).expect(200);
    assert.equal(filtered.body.data.total, 1);
    const sorted = await request(app).get('/api/v1/products').query({ sort: 'discount' }).expect(200);
    assert.equal(sorted.body.data.items[0].slug, 'processor-a');
    await request(app).get('/api/v1/products/hidden-part').expect(404);
    const build = await request(app).post('/api/v1/pc-builder/check').send({ slugs: ['processor-a', 'board-b'] }).expect(200);
    assert.equal(build.body.data.total, 19000);
    assert.equal(build.body.data.issues.length, 1);
  } finally {
    // The database name is generated for this test run only.
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
