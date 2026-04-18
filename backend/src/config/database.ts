import { PrismaClient, Prisma } from '@prisma/client'
import { env } from './env'
import logger from '../utils/logger'

const logConfig: Prisma.LogDefinition[] = env.nodeEnv === 'development'
  ? [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'warn' },
      { emit: 'event', level: 'error' },
    ]
  : [
      { emit: 'event', level: 'warn' },
      { emit: 'event', level: 'error' },
    ]

const prisma = new PrismaClient({
  log: logConfig,
  datasources: {
    db: {
      url: env.databaseUrl,
    },
  },
  errorFormat: env.nodeEnv === 'development' ? 'pretty' : 'minimal',
})

// Query logging in development — slow query threshold: 500ms
if (env.nodeEnv === 'development') {
  // @ts-ignore
  prisma.$on('query', (e: Prisma.QueryEvent) => {
    if (e.duration > 500) {
      logger.warn(`Slow query (${e.duration}ms): ${e.query}`)
    }
  })
}

// @ts-ignore
prisma.$on('warn', (e: Prisma.LogEvent) => logger.warn(`Prisma warn: ${e.message}`))
// @ts-ignore
prisma.$on('error', (e: Prisma.LogEvent) => logger.error(`Prisma error: ${e.message}`))

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect()
  logger.info('Prisma disconnected')
})

export default prisma
