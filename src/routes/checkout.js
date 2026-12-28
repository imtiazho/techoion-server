import { Router } from 'express';
import { OrderError, placeOrder } from '../services/orders.js';
import { EmailOtpError, resendCheckoutOtp, sendCheckoutOtp, verifyCheckoutOtp } from '../services/emailOtp.js';
import { otpRateLimit } from '../middleware/otpRateLimit.js';
import { sendOrderConfirmationEmail } from '../services/orderConfirmationEmail.js';

const router = Router();

const sendOtpLimiter = otpRateLimit({ ipLimit: 15, emailLimit: 5, windowMs: 15 * 60 * 1000 });
const resendOtpLimiter = otpRateLimit({ ipLimit: 15, emailLimit: 5, windowMs: 15 * 60 * 1000 });
const verifyOtpLimiter = otpRateLimit({ ipLimit: 30, emailLimit: 10, windowMs: 15 * 60 * 1000 });

router.post('/send-otp', sendOtpLimiter, async (request, response, next) => {
  try {
    const data = await sendCheckoutOtp(request.body?.name, request.body?.email);
    response.status(200).json({ data });
  } catch (error) {
    if (error instanceof EmailOtpError) return response.status(error.status).json({ error: error.message });
    next(error);
  }
});

router.post('/resend-otp', resendOtpLimiter, async (request, response, next) => {
  try {
    const data = await resendCheckoutOtp(request.body?.email, request.body?.checkoutSessionId);
    response.status(200).json({ data });
  } catch (error) {
    if (error instanceof EmailOtpError) return response.status(error.status).json({ error: error.message });
    next(error);
  }
});

router.post('/verify-otp', verifyOtpLimiter, async (request, response, next) => {
  try {
    const data = await verifyCheckoutOtp(request.body?.email, request.body?.checkoutSessionId, request.body?.otp);
    response.status(200).json({ data });
  } catch (error) {
    if (error instanceof EmailOtpError) return response.status(error.status).json({ error: error.message });
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const order = await placeOrder(request.body || {});
    const confirmationEmail = await sendOrderConfirmationEmail(order._id);
    response.status(201).json({ data: { number: order.number, total: order.total, status: order.status, paymentStatus: order.paymentStatus, confirmationEmail } });
  } catch (error) {
    if (error instanceof OrderError) return response.status(error.status).json({ error: error.message });
    next(error);
  }
});
export default router;
