import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';
import { loadConfig } from './config.js';

async function start(): Promise<void> {
  const config = loadConfig();

  await mongoose.connect(config.MONGODB_URI);

  app.listen(config.PORT, () => {
    console.log(`Server listening on port ${config.PORT}`);
  });
}

start().catch((err: unknown) => {
  console.error(
    'Failed to start server:',
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
