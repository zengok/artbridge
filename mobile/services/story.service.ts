import api from './api'

export interface StoryUser {
  id: string
  username: string
  displayName: string
  avatarUrl?: string | null
}

export interface Story {
  id: string
  mediaUrl: string
  mediaType: 'image' | 'video'
  caption?: string | null
  isViewed: boolean
  createdAt: string
  expiresAt: string
}

export interface StoryGroup {
  user: StoryUser
  stories: Story[]
  hasUnread: boolean
}

export const storyService = {
  /** Takip edilenlerin + kendi hikayeleri */
  async getFeedStories(): Promise<StoryGroup[]> {
    const res = await api.get('/stories/feed')
    return res.data?.data ?? []
  },

  /** Belirli kullanıcının hikayeleri */
  async getUserStories(userId: string): Promise<{ user: StoryUser; stories: Story[] } | null> {
    const res = await api.get(`/stories/user/${userId}`)
    return res.data?.data ?? null
  },

  /** Hikayeyi izlenmiş olarak işaretle */
  async viewStory(storyId: string): Promise<void> {
    await api.post(`/stories/${storyId}/view`).catch(() => {})
  },

  /** Yeni hikaye oluştur */
  async createStory(data: {
    mediaUrl: string
    mediaType: string
    caption?: string
  }): Promise<Story> {
    const res = await api.post('/stories', data)
    return res.data?.data
  },

  /** Hikaye sil */
  async deleteStory(storyId: string): Promise<void> {
    await api.delete(`/stories/${storyId}`)
  },
}
