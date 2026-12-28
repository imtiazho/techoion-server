import test from 'node:test';
import assert from 'node:assert/strict';
import { compareOtp, createOtp, createVerificationToken, hashOtp, hashVerificationToken } from '../src/services/otpSecurity.js';

const secret = 'test-only-otp-hash-secret';

test('OTP generation returns a cryptographic six-digit string and comparison is context-bound', () => {
  const otp = createOtp();
  assert.match(otp, /^\d{6}$/);
  const context = { email: 'customer@example.com', checkoutSessionId: 'session-1', secret };
  const storedHash = hashOtp({ ...context, otp });
  assert.equal(compareOtp(otp, storedHash, context), true);
  assert.equal(compareOtp('000000', storedHash, context), false);
  assert.equal(compareOtp(otp, storedHash, { ...context, email: 'other@example.com' }), false);
});

test('verification token is random and is stored as a one-way hash', () => {
  const token = createVerificationToken();
  assert.ok(token.length >= 40);
  const digest = hashVerificationToken(token);
  assert.notEqual(digest, token);
  assert.equal(digest, hashVerificationToken(token));
});
