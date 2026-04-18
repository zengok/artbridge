import prisma from '../config/database'

export const messageService = {
  /** İki kullanıcı arasındaki konuşmayı getir ya da oluştur */
  async getOrCreateConversation(userId1: string, userId2: string) {
    // Ortak konuşma var mı?
    const existing = await prisma.conversation.findFirst({
      where: {
        participants: {
          every: { userId: { in: [userId1, userId2] } },
        },
      },
      include: {
        participants: { select: { userId: true } },
      },
    })

    if (existing && existing.participants.length === 2) return existing

    // Yoksa yeni konuşma oluştur
    return prisma.conversation.create({
      data: {
        participants: {
          create: [{ userId: userId1 }, { userId: userId2 }],
        },
      },
      include: {
        participants: {
          select: { userId: true, user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
        },
      },
    })
  },

  /** Kullanıcının konuşmalarını listele */
  async getUserConversations(userId: string, cursor?: string, limit = 20) {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      include: {
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true, isVerified: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, content: true, senderId: true, createdAt: true, isRead: true },
        },
      },
    })

    const hasMore = conversations.length > limit
    if (hasMore) conversations.pop()
    const nextCursor = hasMore ? conversations[conversations.length - 1]?.id : undefined

    // Okunmamış sayısı ekle
    const result = conversations.map((conv: typeof conversations[number]) => {
      const other = conv.participants.find((p: { userId: string }) => p.userId !== userId)
      const lastMsg = conv.messages[0]
      const unread = lastMsg && !lastMsg.isRead && lastMsg.senderId !== userId ? 1 : 0
      return { ...conv, otherUser: (other as any)?.user, unreadCount: unread }
    })

    return { items: result, nextCursor, hasMore }
  },

  /** Konuşmadaki mesajları getir */
  async getMessages(conversationId: string, userId: string, cursor?: string, limit = 30) {
    // Kullanıcı bu konuşmanın katılımcısı mı?
    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    })
    if (!participant) throw new Error('Bu konuşmaya erişim yetkiniz yok')

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      include: {
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    })

    const hasMore = messages.length > limit
    if (hasMore) messages.pop()

    // Cursor'ı reverse'den önce yakala (en eski mesajın ID'si — bir önceki sayfayı açmak için)
    const nextCursor = hasMore ? messages[messages.length - 1]?.id : undefined

    // Okunmamış mesajları okundu olarak işaretle + lastReadAt güncelle
    await prisma.$transaction([
      prisma.message.updateMany({
        where: { conversationId, senderId: { not: userId }, isRead: false },
        data: { isRead: true },
      }),
      prisma.conversationParticipant.update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadAt: new Date() },
      }),
    ])

    return {
      items: messages.reverse(), // Kronolojik sıraya çevir (eskiden yeniye)
      nextCursor,
      hasMore,
    }
  },

  /** Mesaj gönder */
  async sendMessage(conversationId: string, senderId: string, content: string, mediaUrl?: string) {
    // Katılımcı kontrolü
    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: senderId } },
    })
    if (!participant) throw new Error('Bu konuşmaya mesaj gönderme yetkiniz yok')

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: { conversationId, senderId, content, mediaUrl },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessage: content.slice(0, 100), lastMessageAt: new Date() },
      }),
    ])

    return message
  },

  /** Konuşmada okunmamış mesaj sayısı */
  async getUnreadCount(userId: string): Promise<number> {
    const participations = await prisma.conversationParticipant.findMany({
      where: { userId },
      select: { conversationId: true },
    })
    const convIds = participations.map((p: { conversationId: string }) => p.conversationId)

    return prisma.message.count({
      where: {
        conversationId: { in: convIds },
        senderId: { not: userId },
        isRead: false,
      },
    })
  },
}
