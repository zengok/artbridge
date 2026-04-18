import { Request, Response } from 'express';
import { messageService } from '../services/message.service';
import logger from '../utils/logger';

const ps = (v: string | string[]): string => (Array.isArray(v) ? v[0] : v);
const qs = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : Array.isArray(v) ? (v[0] as string) : undefined;

export const messageController = {
  // POST /api/v1/messages/conversations
  async getOrCreateConversation(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { targetUserId } = req.body;

      if (!targetUserId) {
        return res.status(400).json({ success: false, error: 'targetUserId zorunludur' });
      }

      const conversation = await messageService.getOrCreateConversation(userId, targetUserId);
      res.json({ success: true, data: { conversation } });
    } catch (error: any) {
      logger.error('[GET OR CREATE CONVERSATION ERROR]', error);
      res.status(500).json({ success: false, error: 'Konuşma açılamadı' });
    }
  },

  // GET /api/v1/messages/conversations
  async getUserConversations(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;

      const result = await messageService.getUserConversations(userId, cursor, limit);
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('[GET CONVERSATIONS ERROR]', error);
      res.status(500).json({ success: false, error: 'Konuşmalar yüklenemedi' });
    }
  },

  // GET /api/v1/messages/conversations/:conversationId
  async getMessages(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const conversationId = ps(req.params.conversationId);
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '30') || 30;

      const result = await messageService.getMessages(conversationId, userId, cursor, limit);
      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('[GET MESSAGES ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Mesajlar yüklenemedi' });
    }
  },

  // POST /api/v1/messages/conversations/:conversationId/send
  async sendMessage(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const conversationId = ps(req.params.conversationId);
      const { content, mediaUrl } = req.body;

      if (!content?.trim()) {
        return res.status(400).json({ success: false, error: 'Mesaj içeriği boş olamaz' });
      }

      const message = await messageService.sendMessage(conversationId, userId, content, mediaUrl);
      res.status(201).json({ success: true, data: { message } });
    } catch (error: any) {
      logger.error('[SEND MESSAGE ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Mesaj gönderilemedi' });
    }
  },

  // GET /api/v1/messages/unread-count
  async getUnreadCount(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const count = await messageService.getUnreadCount(userId);
      res.json({ success: true, data: { count } });
    } catch (error) {
      logger.error('[GET UNREAD COUNT ERROR]', error);
      res.status(500).json({ success: false, error: 'Okunmamış sayısı alınamadı' });
    }
  },
};
