import { Router } from 'express';
import { messageController } from '../controllers/message.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Tüm mesajlaşma endpoint'leri auth gerektirir

// Konuşma aç veya var olanı getir
router.post('/conversations', authenticate, messageController.getOrCreateConversation);

// Kullanıcının konuşmalarını listele
router.get('/conversations', authenticate, messageController.getUserConversations);

// Okunmamış mesaj sayısı
router.get('/unread-count', authenticate, messageController.getUnreadCount);

// Belirli konuşmadaki mesajları getir
router.get('/conversations/:conversationId', authenticate, messageController.getMessages);

// Mesaj gönder
router.post('/conversations/:conversationId/send', authenticate, messageController.sendMessage);

export default router;
