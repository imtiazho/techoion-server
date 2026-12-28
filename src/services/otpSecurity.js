import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '';
  return email;
}

export function createOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashOtp({ email, checkoutSessionId, otp, secret = process.env.OTP_HASH_SECRET }) {
  if (!secret) throw new Error('OTP_HASH_SECRET is not configured.');
  return createHmac('sha256', secret).update(`${email}:${checkoutSessionId}:${otp}`).digest('hex');
}

export function compareOtp(submittedOtp, storedHash, context) {
  const submittedHash = Buffer.from(hashOtp({ ...context, otp: submittedOtp }), 'hex');
  const expectedHash = Buffer.from(storedHash, 'hex');
  return submittedHash.length === expectedHash.length && timingSafeEqual(submittedHash, expectedHash);
}

export function createVerificationToken() {
  return randomBytes(32).toString('base64url');
}

export function hashVerificationToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
