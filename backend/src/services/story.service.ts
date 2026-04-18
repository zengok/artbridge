import prisma from '../config/database'
import { notificationService } from './notification.service'

const STORY_DURATION_HOURS = 24

export const storyService = {
  /** Yeni hikaye oluştur */
  async createStory(data: {
    userId: string
    mediaUrl: string
    mediaType?: string
    caption?: string
  }) {
    const expiresAt = new Date(Date.now() + STORY_DURATION_HOURS * 60 * 60 * 1000)

    return prisma.story.create({
      data: {
        userId: data.userId,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType ?? 'image',
        caption: data.caption,
        expiresAt,
      },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    })
  },

  /** Takip edilen kullanıcıların aktif hikayelerini getir */
  async getFeedStories(currentUserId: string) {
    const now = new Date()

    // Takip edilen kullanıcıları bul
    const follows = await prisma.follow.findMany({
      where: { followerId: currentUserId },
      select: { followingId: true },
    })
    const followingIds = follows.map(f => f.followingId)

    // Kendi hikayeleri + takip edilenler
    const userIds = [currentUserId, ...followingIds]

    const stories = await prisma.story.findMany({
      where: {
        userId: { in: userIds },
        isActive: true,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        views: { where: { userId: currentUserId }, select: { id: true } },
      },
    })

    // Kullanıcı bazında grupla
    const grouped = new Map<string, { user: any; stories: any[]; hasUnread: boolean }>()
    for (const story of stories) {
      const uid = story.userId
      if (!grouped.has(uid)) {
        grouped.set(uid, { user: story.user, stories: [], hasUnread: false })
      }
      const group = grouped.get(uid)!
      const isViewed = story.views.length > 0
      group.stories.push({ ...story, isViewed })
      if (!isViewed) group.hasUnread = true
    }

    // Kendi hikayeleri başa, ardından okunmamışlar önce
    const result = [...grouped.values()].sort((a, b) => {
      if (a.user.id === currentUserId) return -1
      if (b.user.id === currentUserId) return 1
      return Number(b.hasUnread) - Number(a.hasUnread)
    })

    return result
  },

  /** Belirli bir kullanıcının hikayelerini getir */
  async getUserStories(targetUserId: string, currentUserId?: string) {
    const now = new Date()
    return prisma.story.findMany({
      where: { userId: targetUserId, isActive: true, expiresAt: { gt: now } },
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        ...(currentUserId
          ? { views: { where: { userId: currentUserId }, select: { id: true } } }
          : {}),
      },
    })
  },

  /** Hikayeyi görüntüle */
  async viewStory(storyId: string, viewerId: string) {
    const story = await prisma.story.findUnique({
      where: { id: storyId, isActive: true },
      select: { id: true, userId: true, expiresAt: true },
    })
    if (!story) throw new Error('Hikaye bulunamadı veya süresi doldu')
    if (new Date() > story.expiresAt) throw new Error('Hikayenin süresi dolmuş')

    // Upsert — aynı görüntüleme iki kez sayılmasın
    await prisma.storyView.upsert({
      where: { storyId_userId: { storyId, userId: viewerId } },
      create: { storyId, userId: viewerId },
      update: {}, // zaten varsa güncelleme yok
    })

    // viewCount artır (kendi hikayesini izlerse sayma)
    if (story.userId !== viewerId) {
      await prisma.story.update({
        where: { id: storyId },
        data: { viewCount: { increment: 1 } },
      })
    }

    return { viewed: true }
  },

  /** Hikayeyi sil */
  async deleteStory(storyId: string, userId: string) {
    const story = await prisma.story.findUnique({ where: { id: storyId }, select: { userId: true } })
    if (!story) throw new Error('Hikaye bulunamadı')
    if (story.userId !== userId) throw new Error('Bu hikayeyi silme yetkiniz yok')

    return prisma.story.update({ where: { id: storyId }, data: { isActive: false } })
  },

  /** Süresi dolan hikayeleri temizle (cron job için) */
  async cleanExpiredStories() {
    const result = await prisma.story.updateMany({
      where: { expiresAt: { lt: new Date() }, isActive: true },
      data: { isActive: false },
    })
    return { deactivated: result.count }
  },
}
