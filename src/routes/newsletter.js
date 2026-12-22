import { Router } from 'express';
import Newsletter from '../models/Newsletter.js';

const router = Router();
router.post('/', async (request, response) => {
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ error: 'Enter a valid email address.' });
  }
  await Newsletter.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  response.status(200).json({ data: { subscribed: true } });
});
export default router;
