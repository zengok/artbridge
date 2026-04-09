import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import logger from './utils/logger';
import prisma from './config/database';

import { initRankingJob } from './jobs/ranking.job';

const PORT = process.env.PORT || 3000;

app.listen(PORT as number, '0.0.0.0', async () => {
  logger.info(`Server is running on port ${PORT}`);
  
  try {
    // Try to connect to the database but don't crash if it fails during development/offline mode
    await prisma.$connect();
    logger.info('Database connected successfully');
    
    // Start background jobs
    initRankingJob();
    logger.info('Cron jobs initialized');
  } catch (error) {
    logger.error('Failed to connect to the database', error);
  }
});
