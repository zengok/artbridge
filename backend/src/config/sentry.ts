import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { Express } from 'express';
import logger from '../utils/logger';

export const initSentry = (app: Express) => {
  if (!process.env.SENTRY_DSN) {
    logger.warn('SENTRY_DSN not provided. Sentry is disabled.');
    return;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    integrations: [
      // Add profiling integration to Sentry config
      nodeProfilingIntegration(),
    ],
    // Tracing
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0, 
    // Set sampling rate for profiling
    profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
    environment: process.env.NODE_ENV || 'development'
  });

  logger.info('Sentry initialization successful');
};

export const setupSentryErrorHandlers = (app: Express) => {
  if (Sentry.setupExpressErrorHandler) {
    Sentry.setupExpressErrorHandler(app);
  } else {
    // If using older sentry where Handlers exists
    const handlers = (Sentry as any).Handlers;
    if (handlers) {
      app.use(handlers.errorHandler());
    }
  }
};

export default Sentry;
