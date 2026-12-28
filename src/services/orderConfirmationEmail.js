import emailjs from '@emailjs/nodejs';
import Order from '../models/Order.js';

const BDT_FORMATTER = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 });

export function formatBdt(amount) {
  return `৳${BDT_FORMATTER.format(Number(amount) || 0)}`;
}

export function buildOrderConfirmationTemplateParams(order) {
  const items = (order.items || []).map(item => ({
    title: item.title || '',
    sku: item.sku || '',
    quantity: item.quantity,
    line_total: formatBdt(item.unitPrice * item.quantity)
  }));
  const address = order.contact.address || [
    order.contact.streetAddress,
    order.contact.area,
    order.contact.thana,
    order.contact.district
  ].filter(Boolean).join(', ');

  return {
    customer_name: order.contact.name,
    email: order.contact.email,
    order_number: order.number,
    order_status: order.status,
    phone: order.contact.phone,
    address,
    subtotal: formatBdt(order.subtotal),
    delivery_charge: formatBdt(order.deliveryCharge),
    coupon_discount: formatBdt(order.couponDiscount),
    total: formatBdt(order.total),
    payment_method: order.method,
    items,
    items_text: items.map(item => `${item.title} | SKU: ${item.sku} | Qty: ${item.quantity} | ${item.line_total}`).join('\n')
  };
}

async function deliverOrderConfirmationEmail(order) {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_ORDER_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;
  if (![serviceId, templateId, publicKey, privateKey].every(value => typeof value === 'string' && value.trim())) {
    const error = new Error('Order confirmation EmailJS configuration is incomplete.');
    error.code = 'configuration-incomplete';
    throw error;
  }

  await emailjs.send(serviceId, templateId, buildOrderConfirmationTemplateParams(order), { publicKey, privateKey });
}

function deliveryFailureCode(error) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  if (status === 403) return 'emailjs-forbidden';
  if (status === 404) return 'emailjs-resource-not-found';
  if (status === 422) return 'emailjs-invalid-recipient-or-template';
  if (status === 429) return 'emailjs-rate-limited';
  if (status >= 500) return 'emailjs-provider-error';
  if (error?.code === 'configuration-incomplete') return error.code;
  return 'emailjs-request-failed';
}

export async function sendOrderConfirmationEmail(orderId) {
  const attemptedAt = new Date();
  let order;
  try {
    order = await Order.findOneAndUpdate({
      _id: orderId,
      $or: [
        { 'notifications.orderConfirmation.status': 'pending' },
        { 'notifications.orderConfirmation.status': { $exists: false } }
      ]
    }, {
      $set: {
        'notifications.orderConfirmation.status': 'sending',
        'notifications.orderConfirmation.attemptedAt': attemptedAt
      }
    }, { new: true });
  } catch {
    console.error('Order confirmation email claim failed.', { category: 'notification-state-unavailable' });
    return 'failed';
  }

  if (!order) {
    try {
      const existing = await Order.findById(orderId).select('notifications.orderConfirmation.status').lean();
      return existing?.notifications?.orderConfirmation?.status || 'failed';
    } catch {
      return 'failed';
    }
  }

  try {
    await deliverOrderConfirmationEmail(order);
    await Order.updateOne({
      _id: order._id,
      'notifications.orderConfirmation.status': 'sending'
    }, {
      $set: {
        'notifications.orderConfirmation.status': 'sent',
        'notifications.orderConfirmation.sentAt': new Date()
      },
      $unset: { 'notifications.orderConfirmation.failureCode': 1 }
    });
    return 'sent';
  } catch (error) {
    const failureCode = deliveryFailureCode(error);
    try {
      await Order.updateOne({
        _id: order._id,
        'notifications.orderConfirmation.status': 'sending'
      }, {
        $set: {
          'notifications.orderConfirmation.status': 'failed',
          'notifications.orderConfirmation.failedAt': new Date(),
          'notifications.orderConfirmation.failureCode': failureCode
        }
      });
    } catch {
      console.error('Order confirmation notification status update failed.', { category: 'notification-state-unavailable' });
    }
    const status = Number.isInteger(error?.status) ? error.status : 0;
    console.error('Order confirmation email delivery failed.', { status, category: failureCode });
    return 'failed';
  }
}
