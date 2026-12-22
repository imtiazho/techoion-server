import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import dns from "node:dns";

// Set the DNS server to use for resolving hostnames
dns.setServers(['8.8.8.8', '8.8.4.4']);

try {
  await connectDatabase();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log('Techorion API listening on port ' + port));
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exitCode = 1;
}
