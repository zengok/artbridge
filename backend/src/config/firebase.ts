import * as admin from 'firebase-admin';
import logger from '../utils/logger';

try {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
    logger.info('Firebase Admin SDK initialized successfully');
  } else {
    logger.warn('Firebase config missing from .env. Push notifications will be disabled.');
  }
} catch (error) {
  logger.error('Error initializing Firebase Admin SDK', error);
}

export const messaging = admin.apps.length > 0 ? admin.messaging() : null;
export default admin;
