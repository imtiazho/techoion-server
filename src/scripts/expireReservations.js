import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { expireReservations } from '../services/orders.js';

try {
  await connectDatabase();
  console.log('Reservations processed:', await expireReservations());
} finally { await mongoose.disconnect(); }
