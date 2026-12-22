import { Router } from 'express';
import { OrderError, placeOrder } from '../services/orders.js';

const router = Router();
router.post('/', async (request, response, next) => {
  try {
    const order = await placeOrder(request.body || {});
    response.status(201).json({ data: { number: order.number, total: order.total, status: order.status, paymentStatus: order.paymentStatus } });
  } catch (error) {
    if (error instanceof OrderError) return response.status(error.status).json({ error: error.message });
    next(error);
  }
});
export default router;
