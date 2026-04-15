import 'dotenv/config';
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import passport from './config/passport';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';
import { generalLimiter } from './middleware/rateLimiter.middleware';
import logger from './utils/logger';
import { initSentry, setupSentryErrorHandlers } from './config/sentry';

const app: Express = express();

initSentry(app);

// For Sentry v8 compatibility
const SentryNode = require('@sentry/node');
if (SentryNode.Handlers) {
  app.use(SentryNode.Handlers.requestHandler());
  app.use(SentryNode.Handlers.tracingHandler());
}

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://via.placeholder.com'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression({
  level: 6,
  threshold: 1024,
}));

// Passport (stateless — no sessions needed)
app.use(passport.initialize());

// Rate limiting
app.use('/api/', generalLimiter);

// Request logging
app.use(
  morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim())
    }
  })
);

// Health check (root)
app.get('/', (req, res) => {
  res.status(200).json({ success: true, message: 'ArtBridge API v1 Running' });
});

// Routes
app.use('/api/v1', routes);

// Sentry Error Handler
setupSentryErrorHandlers(app);

// Generic Error Handler
app.use(errorHandler);

export default app;
