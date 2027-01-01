import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createSign } from 'node:crypto';
import request from 'supertest';
import app from '../src/app.js';

const projectId = 'techoion-admin-test';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const priorProject = process.env.FIREBASE_PROJECT_ID;
const priorAdmins = process.env.ADMIN_EMAILS;

function tokenFor(email, overrides = {}) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', kid: 'test-key' });
  const payload = encode({ aud: projectId, iss: `https://securetoken.google.com/${projectId}`, sub: 'admin-test-user', user_id: 'admin-test-user', email, email_verified: false, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, ...overrides });
  const signer = createSign('RSA-SHA256'); signer.update(`${header}.${payload}`); signer.end();
  return `${header}.${payload}.${signer.sign(privateKey).toString('base64url')}`;
}

before(() => {
  process.env.FIREBASE_PROJECT_ID = projectId;
  process.env.ADMIN_EMAILS = 'axubair9@gmail.com, alihaidersami626@gmail.com';
  globalThis.fetch = async () => ({ ok: true, headers: { get: () => 'public, max-age=3600' }, json: async () => ({ 'test-key': publicKey.export({ type: 'spki', format: 'pem' }) }) });
});

after(() => {
  if (priorProject === undefined) delete process.env.FIREBASE_PROJECT_ID; else process.env.FIREBASE_PROJECT_ID = priorProject;
  if (priorAdmins === undefined) delete process.env.ADMIN_EMAILS; else process.env.ADMIN_EMAILS = priorAdmins;
});

test('allows an allowlisted Firebase account without email_verified claim', async () => {
  const response = await request(app).get('/api/v1/admin/me').set('Authorization', `Bearer ${tokenFor('axubair9@gmail.com')}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.email, 'axubair9@gmail.com');
});

test('rejects a valid Firebase token for an email outside the admin allowlist', async () => {
  const response = await request(app).get('/api/v1/admin/me').set('Authorization', `Bearer ${tokenFor('someone@example.com')}`);
  assert.equal(response.status, 403);
  assert.equal(response.body.error, 'This account does not have admin access.');
});

test('requires a Firebase bearer token', async () => {
  const response = await request(app).get('/api/v1/admin/me');
  assert.equal(response.status, 401);
});
