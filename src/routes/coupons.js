import { Router } from 'express';
import { quoteCoupon } from '../services/coupons.js';

const router = Router();
router.post('/quote', async (request, response) => {
  const quote = await quoteCoupon(request.body?.code, request.body?.items);
  if (!quote) return response.status(400).json({ error: 'Coupon is unavailable for this order.' });
  response.json({ data: { code: quote.coupon.code, subtotal: quote.subtotal, discount: quote.discount } });
});
export default router;
