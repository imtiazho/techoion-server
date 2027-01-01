import { Router } from 'express';
import Order from '../models/Order.js';
import TrackingLog from '../models/TrackingLog.js';

const router = Router();

function normalizedPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('00880')) digits = '0' + digits.slice(5);
  else if (digits.startsWith('880')) digits = '0' + digits.slice(3);
  return digits;
}

function legacyTimeline(order) {
  const history = order.history || [];
  return history.map((entry, index) => ({
    event: index === 0 && entry.status === 'pending' ? 'order_placed' : 'status_changed',
    status: entry.status,
    title: entry.status === 'pending' ? 'Order placed' : 'Order ' + String(entry.status || '').replaceAll('_', ' '),
    message: entry.status === 'pending' ? 'We received your order. It is waiting for confirmation.' : 'Your order status was updated to ' + String(entry.status || '').replaceAll('_', ' ') + '.',
    createdAt: entry.date || order.createdAt
  }));
}

router.post('/', async (request, response) => {
  const number = typeof request.body?.number === 'string' ? request.body.number.trim().toUpperCase() : '';
  const phone = normalizedPhone(request.body?.phone);
  if (!/^TC-[A-Z0-9-]{6,40}$/.test(number) || phone.length < 10 || phone.length > 15) {
    return response.status(400).json({ error: 'Enter the order number and checkout phone number.' });
  }

  const order = await Order.findOne({ number }).lean();
  if (!order || normalizedPhone(order.contact?.phone) !== phone) {
    return response.status(404).json({ error: 'We could not find an order matching those details.' });
  }

  const logs = await TrackingLog.find({ order: order._id, visibility: 'customer' })
    .select('event status title message createdAt')
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  response.json({ data: {
    number: order.number,
    status: order.status,
    paymentStatus: order.paymentStatus,
    method: order.method,
    createdAt: order.createdAt,
    total: order.total,
    shipment: order.shipment ? { courier: order.shipment.courier, consignmentId: order.shipment.consignmentId, trackingUrl: order.shipment.trackingUrl } : null,
    deliveryCharge: order.deliveryCharge,
    items: (order.items || []).map(item => ({ title: item.title, sku: item.sku, quantity: item.quantity, unitPrice: item.unitPrice })),
    logs: logs.length ? logs : legacyTimeline(order)
  } });
});

export default router;
