import api from './api'
import { ArtCategory } from '../types'

export interface RankingEntry {
  rank: number
  score: number
  user: {
    id: string
    username: string
    displayName: string
    avatarUrl?: string | null
    artCategories?: ArtCategory[]
  }
  postCount: number
  likeCount: number
  commentCount: number
}

export const rankingService = {
  /** Bu ayın sıralamasını getir */
  async getCurrentRankings(category: ArtCategory): Promise<RankingEntry[]> {
    const res = await api.get(`/rankings/${category}`)
    return res.data?.data?.rankings ?? res.data?.data ?? []
  },

  /** Belirli ay/yıl sıralaması */
  async getHistoricalRankings(
    category: ArtCategory,
    year: number,
    month: number
  ): Promise<RankingEntry[]> {
    const res = await api.get(`/rankings/${category}/${year}/${month}`)
    return res.data?.data?.rankings ?? res.data?.data ?? []
  },
}
