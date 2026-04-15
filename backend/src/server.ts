import dotenv from 'dotenv'
dotenv.config()

// env.ts must be imported after dotenv.config() so process.env is populated
import { env } from './config/env'
import app from './app'
import logger from './utils/logger'
import prisma from './config/database'
import { initRankingJob } from './jobs/ranking.job'

app.listen(env.port, '0.0.0.0', async () => {
  logger.info(`Server is running on port ${env.port} [${env.nodeEnv}]`)
  
  try {
    await prisma.$connect()
    logger.info('Database connected successfully')
    initRankingJob()
    logger.info('Cron jobs initialized')
  } catch (error) {
    logger.error('Failed to connect to the database', error)
  }
})
