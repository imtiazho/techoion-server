import 'dotenv/config';
import { createReservationQueue } from '../queues/reservations.js';

const { queue, connection } = createReservationQueue();
try { console.log(await queue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed')); }
finally { await queue.close(); await connection.quit(); }
