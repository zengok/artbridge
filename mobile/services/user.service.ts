import api from './api';

export const userService = {
  async getMyProfile() {
    const response = await api.get('/users/me');
    return response.data.data.user;
  },
  
  async getUserProfile(userId: string) {
    const response = await api.get(`/users/${userId}`);
    return response.data.data.user;
  },
  
  async updateProfile(data: { displayName?: string; bio?: string; avatarUrl?: string }) {
    const response = await api.put('/users/me', data);
    return response.data.data.user;
  },
  
  async followUser(userId: string) {
    const response = await api.post(`/users/${userId}/follow`);
    return response.data.data;
  },
  
  async unfollowUser(userId: string) {
    const response = await api.delete(`/users/${userId}/follow`);
    return response.data.data;
  },
  
  async getUserPosts(userId: string, cursor?: string) {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/users/${userId}/posts?${params}`);
    return response.data.data;
  },

  async searchUsers(
    query: string,
    cursor?: string,
    limit: number = 20
  ): Promise<{ data: any[]; nextCursor: string | null; hasMore: boolean }> {
    const params = new URLSearchParams();
    params.append('q', query);
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());
    const response = await api.get(`/users/search?${params}`);
    return response.data.data;
  },
};
