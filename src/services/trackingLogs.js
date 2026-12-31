import TrackingLog from '../models/TrackingLog.js';

export async function addTrackingLog({ order, event, sourceKey, title, message, status, visibility = 'customer', actor = {}, amount, metadata }, session) {
  const [log] = await TrackingLog.create([{
    order: order._id,
    orderNumber: order.number,
    sourceKey,
    event,
    status,
    title,
    message,
    visibility,
    actorType: actor.type || 'system',
    actorId: actor.id,
    actorName: actor.name,
    amount,
    metadata
  }], session ? { session } : {});
  return log;
}

export function getStatusTrackingCopy(status, actorType = 'system') {
  const messages = {
    confirmed: ['Order confirmed', 'Your order has been confirmed by Techorion.'],
    processing: ['Preparing your order', 'Your products are being prepared for dispatch.'],
    ready_to_ship: ['Ready to ship', 'Your order is packed and ready for the courier.'],
    shipped: ['Order shipped', 'Your order has been handed to the courier.'],
    delivered: ['Order delivered', 'Your order has been delivered. Cash on delivery payment may still be due.'],
    cancelled: actorType === 'system'
      ? ['Reservation expired', 'The order was cancelled because its stock reservation expired.']
      : ['Order cancelled', 'Your order has been cancelled.'],
    returned: ['Order returned', 'The return for this order has been recorded.']
  };
  return messages[status] || ['Order updated', 'The order status has been updated.'];
}
