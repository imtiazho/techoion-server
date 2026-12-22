import 'dotenv/config';
import { Worker } from 'bullmq';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { createReservationQueue } from '../queues/reservations.js';
import { expireReservations } from '../services/orders.js';

await connectDatabase();
const { queue, connection } = createReservationQueue();
await queue.upsertJobScheduler('expire-reservations', { every: 60000 }, {
  name: 'expire-reservations',
  opts: { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 100, removeOnFail: 100 }
});
const worker = new Worker('techorion-reservations', async job => {
  if (job.name === 'expire-reservations') return expireReservations();
  throw new Error('Unknown job: ' + job.name);
}, { connection });
worker.on('failed', (job, error) => console.error('Job failed:', job?.id, error.message));

async function close() {
  await worker.close();
  await queue.close();
  await connection.quit();
  await mongoose.disconnect();
}
process.once('SIGINT', close);
process.once('SIGTERM', close);
