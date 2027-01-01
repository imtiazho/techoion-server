import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import mongoose from 'mongoose';
import dns from "node:dns";

// Set the DNS server to use for resolving hostnames
dns.setServers(['8.8.8.8', '8.8.4.4']);

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log('Techorion API listening on port ' + port);
  connectDatabase().then(() => console.log('MongoDB connection ready'))
    .catch(error => console.error('MongoDB startup connection failed:', error.message));
});

mongoose.connection.on('connected', () => console.log('MongoDB connected'));
