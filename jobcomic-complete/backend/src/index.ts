// src/index.ts
import 'dotenv/config';
import { app } from './app';
import { startCronJobs } from './services/cronService';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

const server = app.listen(PORT, () => {
  logger.info(`🚀 JobComic backend running on port ${PORT}`, {
    env: process.env.NODE_ENV ?? 'development',
    port: PORT,
  });

  // Start hourly cron jobs
  startCronJobs();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received');
  server.close(() => process.exit(0));
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason });
});
