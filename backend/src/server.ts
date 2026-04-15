import dotenv from 'dotenv'
dotenv.config()

// env.ts must be imported after dotenv.config() so process.env is populated
import { env } from './config/env'
import app from './app'
import logger from './utils/logger'
import prisma from './config/database'
import { initRankingJob } from './jobs/ranking.job'

async function bootstrap() {
  try {
    await prisma.$connect()
    logger.info('Database connected successfully')
  } catch (error) {
    logger.error('Failed to connect to the database. Server will not start.', error)
    process.exit(1)
  }

  app.listen(env.port, '0.0.0.0', () => {
    logger.info(`Server is running on port ${env.port} [${env.nodeEnv}]`)
    initRankingJob()
    logger.info('Cron jobs initialized')
  })
}

bootstrap()
