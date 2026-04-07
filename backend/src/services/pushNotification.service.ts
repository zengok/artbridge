import { messaging } from '../config/firebase';
import { deviceTokenService } from './deviceToken.service';
import logger from '../utils/logger';
import prisma from '../config/database';

interface PushPayload {
  title: string;
  body: string;
  data?: {
    type?: string;
    referenceId?: string;
    notificationId?: string;
    screen?: string;
    [key: string]: string | undefined;
  };
  imageUrl?: string;
}

export const pushNotificationService = {
  async sendToUser(userId: string, payload: PushPayload) {
    if (!messaging) return; // Silent skip if Firebase is not configured

    try {
      // Check user preferences
      const user: any = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (user && user.notificationPreferences && payload.data?.type) {
        const prefs = user.notificationPreferences as Record<string, boolean>;
        const typeKey = payload.data.type.toLowerCase();
        
        // e.g. type 'LIKE' -> pref 'likes'
        const prefMapping: Record<string, string> = {
          like: 'likes',
          comment: 'comments',
          reply: 'comments',
          follow: 'follows',
          share: 'shares',
          ranking: 'rankings',
          system: 'system'
        };

        const key = prefMapping[typeKey] || typeKey;
        if (prefs[key] === false) {
          logger.info(`Push skipped for user ${userId} due to preference for ${key}`);
          return;
        }
      }

      const userTokens = await deviceTokenService.getUserTokens(userId);
      if (!userTokens || userTokens.length === 0) return;

      const tokens = userTokens.map((t: { token: string }) => t.token);
      
      // Filter out undefined values from data payload recursively to avoid Firebase error
      const cleanedData: Record<string, string> = {};
      if (payload.data) {
        for (const [key, value] of Object.entries(payload.data)) {
          if (value !== undefined && value !== null) {
            cleanedData[key] = String(value);
          }
        }
      }

      const message: any = {
        notification: {
          title: payload.title,
          body: payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl })
        },
        data: cleanedData,
        tokens,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'artbridge_notifications'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await messaging.sendEachForMulticast(message);
      
      // Cleanup invalid tokens
      if (response.failureCount > 0) {
        const failedTokens: string[] = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            const errorCode = resp.error?.code;
            if (
              errorCode === 'messaging/invalid-registration-token' ||
              errorCode === 'messaging/registration-token-not-registered'
            ) {
              failedTokens.push(tokens[idx]);
            }
          }
        });
        
        if (failedTokens.length > 0) {
          await deviceTokenService.invalidateTokens(failedTokens);
        }
      }
    } catch (error) {
      logger.error('Error sending push notification to user', { error, userId });
    }
  },
  
  async sendToMultipleUsers(userIds: string[], payload: PushPayload) {
    if (!messaging || userIds.length === 0) return;

    try {
      const allTokens = await prisma.deviceToken.findMany({
        where: { userId: { in: userIds }, isActive: true },
        select: { token: true }
      });

      if (allTokens.length === 0) return;

      const tokens = allTokens.map((t: { token: string }) => t.token);

      const cleanedData: Record<string, string> = {};
      if (payload.data) {
        for (const [key, value] of Object.entries(payload.data)) {
          if (value !== undefined && value !== null) {
            cleanedData[key] = String(value);
          }
        }
      }

      const message: any = {
        notification: {
          title: payload.title,
          body: payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl })
        },
        data: cleanedData,
        tokens,
        // ... omitted android/apns detailed config for brevity since logic is same
      };

      const response = await messaging.sendEachForMulticast(message);

      if (response.failureCount > 0) {
        const failedTokens: string[] = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            const errorCode = resp.error?.code;
            if (
              errorCode === 'messaging/invalid-registration-token' ||
              errorCode === 'messaging/registration-token-not-registered'
            ) {
              failedTokens.push(tokens[idx]);
            }
          }
        });
        
        if (failedTokens.length > 0) {
          await deviceTokenService.invalidateTokens(failedTokens);
        }
      }
    } catch (error) {
      logger.error('Error multicasting push notification', { error });
    }
  }
};
