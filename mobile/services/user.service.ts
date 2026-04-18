import api from './api';
import { UserProfile, PaginatedResponse, Post, ArtCategory } from '../types';

export const userService = {
  async getMyProfile(): Promise<UserProfile> {
    const response = await api.get('/users/me');
    return response.data.data.user;
  },

  async getUserProfile(userId: string): Promise<UserProfile> {
    const response = await api.get(`/users/${userId}`);
    return response.data.data.user;
  },

  async updateProfile(data: { displayName?: string; bio?: string; avatarUrl?: string; artCategories?: ArtCategory[] }): Promise<UserProfile> {
    const response = await api.put('/users/me', data);
    return response.data.data.user;
  },

  async followUser(userId: string): Promise<{ isFollowing: boolean }> {
    const response = await api.post(`/users/${userId}/follow`);
    return response.data.data;
  },

  async unfollowUser(userId: string): Promise<{ isFollowing: boolean }> {
    const response = await api.delete(`/users/${userId}/follow`);
    return response.data.data;
  },

  async getUserPosts(userId: string, cursor?: string): Promise<PaginatedResponse<Post>> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/users/${userId}/posts?${params}`);
    return response.data.data;
  },

  // Kullanıcı ara
  async searchUsers(
    query: string,
    cursor?: string
  ): Promise<{ items: UserProfile[]; nextCursor?: string; hasMore: boolean }> {
    const params = new URLSearchParams();
    params.append('q', query);
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/users/search?${params.toString()}`);
    return response.data.data;
  },
};
