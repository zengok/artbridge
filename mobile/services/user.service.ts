import api from './api';
import { PaginatedResponse, Post, UserProfile } from '../types';

export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get('/users/me');
  return response.data.data;
};

export const getUserProfile = async (id: string): Promise<UserProfile> => {
  const response = await api.get(`/users/${id}`);
  return response.data.data;
};

export const updateProfile = async (data: any): Promise<UserProfile> => {
  const response = await api.put('/users/me', data);
  return response.data.data;
};

export const followUser = async (id: string): Promise<void> => {
  await api.post(`/users/${id}/follow`);
};

export const unfollowUser = async (id: string): Promise<void> => {
  await api.delete(`/users/${id}/follow`);
};

export const getUserPosts = async (id: string, cursor?: string): Promise<PaginatedResponse<Post>> => {
  const response = await api.get(`/users/${id}/posts`, { params: { cursor } });
  return response.data.data;
};
