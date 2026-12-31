import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Order from '../models/Order.js';
import TrackingLog from '../models/TrackingLog.js';
import { getStatusTrackingCopy } from '../services/trackingLogs.js';

try {
  await connectDatabase();
  await TrackingLog.init();
  let scanned = 0;
  let inserted = 0;
  let operations = [];

  async function flush() {
    if (!operations.length) return;
    const result = await TrackingLog.bulkWrite(operations, { ordered: false });
    inserted += result.upsertedCount;
    operations = [];
  }

  for await (const order of Order.find({}).select('_id number status history createdAt').lean().cursor()) {
    scanned += 1;
    const history = order.history?.length ? order.history : [{ status: order.status || 'pending', date: order.createdAt }];
    history.forEach((entry, index) => {
      const placed = index === 0 && entry.status === 'pending';
      const [title, message] = placed
        ? ['Order placed', 'We received your order. It is waiting for confirmation.']
        : getStatusTrackingCopy(entry.status, 'admin');
      operations.push({ updateOne: {
        filter: { order: order._id, sourceKey: 'history-' + index },
        update: { $setOnInsert: {
          order: order._id,
          orderNumber: order.number,
          sourceKey: 'history-' + index,
          event: placed ? 'order_placed' : 'status_changed',
          status: entry.status,
          title,
          message,
          visibility: 'customer',
          actorType: placed ? 'customer' : 'system',
          createdAt: entry.date || order.createdAt || new Date()
        } },
        upsert: true
      } });
    });
    if (operations.length >= 500) await flush();
  }
  await flush();
  console.log(`Tracking log backfill complete. Orders scanned: ${scanned}; logs inserted: ${inserted}.`);
} catch (error) {
  console.error('Tracking log backfill failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
