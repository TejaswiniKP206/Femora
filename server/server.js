import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';

try {
  await connectDb();
} catch {
  process.exit(1);
}

const server = createApp().listen(env.PORT, () => {
  console.log(`Femora API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
