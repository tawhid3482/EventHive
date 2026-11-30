import { app, ensureDatabaseInitialized } from './app';
import { pool } from './config/db';
import { env } from './config/env';

const start = async (): Promise<void> => {
  try {
    await ensureDatabaseInitialized();
    const server = app.listen(env.PORT, () => console.log(`EventHive API listening on port ${env.PORT}`));

    const shutdown = (): void => {
      server.close(() => { void pool.end().finally(() => process.exit(0)); });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to initialize database', error);
    await pool.end();
    process.exitCode = 1;
  }
};

void start();
