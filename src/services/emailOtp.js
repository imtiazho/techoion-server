import { randomUUID } from 'node:crypto';
import EmailOtp from '../models/EmailOtp.js';
import { deliverOtpEmail } from './emailOtpDelivery.js';
import { compareOtp, createOtp, createVerificationToken, hashOtp, hashVerificationToken, normalizeEmail } from './otpSecurity.js';

const OTP_LIFETIME_MS = 5 * 60 * 1000;
const TOKEN_LIFETIME_MS = 15 * 60 * 1000;
const CLEANUP_DELAY_MS = 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_RESENDS = 3;

export class EmailOtpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function validateSessionId(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new EmailOtpError('Checkout session is invalid. Please start checkout again.');
  }
}

function validateCustomer(rawName, rawEmail) {
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const email = normalizeEmail(rawEmail);
  if (name.length < 2 || name.length > 120) throw new EmailOtpError('Enter a valid customer name.');
  if (!email) throw new EmailOtpError('Enter a valid email address.');
  return { name, email };
}

export async function sendCheckoutOtp(rawName, rawEmail) {
  const { name, email } = validateCustomer(rawName, rawEmail);
  if (!process.env.OTP_HASH_SECRET) throw new EmailOtpError('OTP verification is not configured.', 503);

  const checkoutSessionId = randomUUID();
  const otp = createOtp();
  const now = new Date();
  const record = await EmailOtp.create({
    name,
    email,
    otpHash: hashOtp({ email, checkoutSessionId, otp }),
    checkoutSessionId,
    expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
    attempts: 0,
    verified: false,
    createdAt: now,
    resendCount: 0,
    lastSentAt: now,
    cleanupAt: new Date(now.getTime() + CLEANUP_DELAY_MS)
  });

  try {
    await deliverOtpEmail({ name, email, otp });
  } catch (error) {
    await EmailOtp.deleteOne({ _id: record._id, verified: false });
    if (error?.status) throw new EmailOtpError(error.message, error.status);
    throw new EmailOtpError('We could not send your verification email. Please try again later.', 502);
  }

  return { checkoutSessionId, expiresIn: OTP_LIFETIME_MS / 1000, resendAfter: RESEND_COOLDOWN_MS / 1000 };
}

export async function resendCheckoutOtp(rawEmail, checkoutSessionId) {
  const { email } = validateCustomer('Guest', rawEmail);
  validateSessionId(checkoutSessionId);
  const record = await EmailOtp.findOne({ email, checkoutSessionId });
  if (!record || record.verified || record.tokenUsedAt) throw new EmailOtpError('Start email verification again.', 409);
  const now = new Date();
  const nextAllowedAt = new Date(record.lastSentAt.getTime() + RESEND_COOLDOWN_MS);
  if (nextAllowedAt > now) throw new EmailOtpError(`Please wait ${Math.ceil((nextAllowedAt - now) / 1000)} seconds before requesting another code.`, 429);
  if (record.resendCount >= MAX_RESENDS) throw new EmailOtpError('You have reached the resend limit. Start a new checkout later.', 429);

  const lockUntil = new Date(now.getTime() + 120_000);
  const claimed = await EmailOtp.findOneAndUpdate({
    _id: record._id,
    verified: false,
    tokenUsedAt: null,
    resendCount: { $lt: MAX_RESENDS },
    lastSentAt: { $lte: new Date(now.getTime() - RESEND_COOLDOWN_MS) },
    $or: [{ sendLockUntil: null }, { sendLockUntil: { $exists: false } }, { sendLockUntil: { $lte: now } }]
  }, {
    $set: { otpHash: null, expiresAt: now, lastSentAt: now, attempts: 0, sendLockUntil: lockUntil },
    $inc: { resendCount: 1 }
  }, { new: true });
  if (!claimed) throw new EmailOtpError('A verification email is already being sent. Please wait a moment.', 429);

  const otp = createOtp();
  try {
    await deliverOtpEmail({ name: record.name, email, otp });
    const sentAt = new Date();
    const updated = await EmailOtp.updateOne({ _id: record._id, sendLockUntil: lockUntil, verified: false }, {
      $set: {
        otpHash: hashOtp({ email, checkoutSessionId, otp }),
        expiresAt: new Date(sentAt.getTime() + OTP_LIFETIME_MS),
        lastSentAt: sentAt,
        cleanupAt: new Date(sentAt.getTime() + CLEANUP_DELAY_MS)
      },
      $unset: { sendLockUntil: 1 }
    });
    if (!updated.modifiedCount) throw new EmailOtpError('Could not activate the new code. Please start email verification again.', 409);
  } catch (error) {
    await EmailOtp.updateOne({ _id: record._id, sendLockUntil: lockUntil }, { $unset: { sendLockUntil: 1 } });
    if (error instanceof EmailOtpError) throw error;
    throw new EmailOtpError('We could not send your verification email. Please try again later.', 502);
  }
  return { expiresIn: OTP_LIFETIME_MS / 1000, resendAfter: RESEND_COOLDOWN_MS / 1000 };
}

export async function verifyCheckoutOtp(rawEmail, checkoutSessionId, submittedOtp) {
  const { email } = validateCustomer('Guest', rawEmail);
  validateSessionId(checkoutSessionId);
  if (typeof submittedOtp !== 'string' || !/^\d{6}$/.test(submittedOtp)) throw new EmailOtpError('Enter the 6-digit verification code.');

  const record = await EmailOtp.findOne({ email, checkoutSessionId });
  const now = new Date();
  if (!record || record.verified || record.tokenUsedAt) throw new EmailOtpError('This code is invalid or has already been used.', 409);
  if (record.expiresAt <= now || !record.otpHash) throw new EmailOtpError('This code has expired or is being resent. Request a new code.', 410);
  if (record.attempts >= MAX_ATTEMPTS) throw new EmailOtpError('Too many incorrect codes. Request a new code.', 429);

  const context = { email, checkoutSessionId };
  if (!compareOtp(submittedOtp, record.otpHash, context)) {
    const updated = await EmailOtp.findOneAndUpdate({
      _id: record._id,
      otpHash: record.otpHash,
      attempts: { $lt: MAX_ATTEMPTS },
      expiresAt: { $gt: now },
      verified: false
    }, { $inc: { attempts: 1 } }, { new: true });
    if (!updated) throw new EmailOtpError('Too many incorrect codes or code expired. Request a new code.', 429);
    if (updated.attempts >= MAX_ATTEMPTS) throw new EmailOtpError('Too many incorrect codes. Request a new code.', 429);
    throw new EmailOtpError('That code is incorrect. Check it and try again.');
  }

  const verificationToken = createVerificationToken();
  const tokenExpiresAt = new Date(now.getTime() + TOKEN_LIFETIME_MS);
  const verified = await EmailOtp.findOneAndUpdate({
    _id: record._id,
    otpHash: record.otpHash,
    attempts: { $lt: MAX_ATTEMPTS },
    expiresAt: { $gt: now },
    verified: false,
    tokenUsedAt: null
  }, {
    $set: {
      verified: true,
      verificationTokenHash: hashVerificationToken(verificationToken),
      verificationTokenExpiresAt: tokenExpiresAt,
      cleanupAt: new Date(tokenExpiresAt.getTime() + CLEANUP_DELAY_MS)
    },
    $unset: { otpHash: 1, sendLockUntil: 1 }
  }, { new: true });
  if (!verified) throw new EmailOtpError('This code is invalid or has already been used.', 409);
  return { verificationToken, expiresIn: TOKEN_LIFETIME_MS / 1000 };
}
