import * as admin from 'firebase-admin'
import logger from '../utils/logger'
import { env } from './env'

try {
  if (env.firebaseProjectId && env.firebasePrivateKey && env.firebaseClientEmail) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebaseProjectId,
        privateKey: env.firebasePrivateKey.replace(/\\n/g, '\n'),
        clientEmail: env.firebaseClientEmail,
      }),
    })
    logger.info('Firebase Admin SDK initialized successfully');
  } else {
    logger.warn('Firebase config missing from .env. Push notifications will be disabled.')
  }
} catch (error) {
  logger.error('Error initializing Firebase Admin SDK', error)
}

export const messaging = admin.apps.length > 0 ? admin.messaging() : null
export default admin
