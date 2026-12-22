import IORedis from 'ioredis';
import { Queue } from 'bullmq';

export function createReservationQueue() {
  if (!process.env.REDIS_URL) throw new Error('Set REDIS_URL to run background jobs.');
  const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
  const queue = new Queue('techorion-reservations', { connection });
  return { queue, connection };
}
