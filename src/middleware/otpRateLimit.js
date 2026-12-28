import OtpRateLimit from '../models/OtpRateLimit.js';
import { createHmac } from 'node:crypto';

async function incrementBucket({ scope, subject, max, windowMs }) {
  const secret = process.env.OTP_HASH_SECRET;
  if (!secret) throw new Error('OTP_HASH_SECRET is not configured.');
  const windowNumber = Math.floor(Date.now() / windowMs);
  const expiresAt = new Date((windowNumber + 1) * windowMs + 60_000);
  const digest = createHmac('sha256', secret).update(`${scope}:${subject}:${windowNumber}`).digest('hex');
  const key = `${scope}:${digest}`;
  let bucket;
  try {
    bucket = await OtpRateLimit.findOneAndUpdate({ key }, {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt }
    }, { upsert: true, new: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    bucket = await OtpRateLimit.findOneAndUpdate({ key }, { $inc: { count: 1 } }, { new: true });
  }
  return { allowed: bucket.count <= max, retryAfter: Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 1000)) };
}

export function otpRateLimit({ emailLimit, ipLimit, windowMs }) {
  return async (request, response, next) => {
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const ip = request.ip || request.socket?.remoteAddress || 'unknown';
    try {
      const ipBucket = await incrementBucket({ scope: 'ip', subject: ip, max: ipLimit, windowMs });
      const emailBucket = email
        ? await incrementBucket({ scope: 'email', subject: email, max: emailLimit, windowMs })
        : { allowed: true };
      if (!ipBucket.allowed || !emailBucket.allowed) {
        response.set('Retry-After', String(Math.max(ipBucket.retryAfter || 1, emailBucket.retryAfter || 1)));
        return response.status(429).json({ error: 'Too many verification requests. Please wait and try again.' });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
