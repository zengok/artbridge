import prisma from '../config/database';
import logger from '../utils/logger';

export const deviceTokenService = {
  async registerToken(userId: string, token: string, platform: string, deviceName?: string) {
    try {
      const existingToken = await prisma.deviceToken.findUnique({
        where: { token }
      });

      if (existingToken) {
        return prisma.deviceToken.update({
          where: { token },
          data: {
            userId, // Update user if token was transferred to another account
            isActive: true,
            lastUsedAt: new Date(),
            deviceName: deviceName || existingToken.deviceName
          }
        });
      }

      // Cleanup old tokens (older than 90 days or inactive ones older than 30 days)
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      await prisma.deviceToken.deleteMany({
        where: {
          OR: [
            { lastUsedAt: { lt: ninetyDaysAgo } },
            { isActive: false, lastUsedAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }
          ]
        }
      });

      return prisma.deviceToken.create({
        data: {
          userId,
          token,
          platform,
          deviceName,
          isActive: true
        }
      });
    } catch (error) {
      logger.error('Error registering device token:', error);
      throw error;
    }
  },

  async removeToken(userId: string, token: string) {
    try {
      await prisma.deviceToken.updateMany({
        where: { userId, token },
        data: { isActive: false }
      });
    } catch (error) {
      logger.error('Error removing device token:', error);
    }
  },

  async getUserTokens(userId: string) {
    return prisma.deviceToken.findMany({
      where: { userId, isActive: true },
      select: { token: true, platform: true }
    });
  },

  async invalidateTokens(tokens: string[]) {
    if (!tokens || tokens.length === 0) return;
    
    try {
      await prisma.deviceToken.updateMany({
        where: { token: { in: tokens } },
        data: { isActive: false }
      });
    } catch (error) {
      logger.error('Error invalidating tokens:', error);
    }
  }
};
