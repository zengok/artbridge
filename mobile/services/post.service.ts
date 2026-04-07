import api from './api';
import { PaginatedResponse, Post, CreatePostData } from '../types';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export const getFeed = async (cursor?: string): Promise<PaginatedResponse<Post>> => {
  const response = await api.get('/posts/feed', { params: { cursor } });
  return response.data.data;
};

export const getExplore = async (category?: string, cursor?: string): Promise<PaginatedResponse<Post>> => {
  const response = await api.get('/posts/explore', { params: { category, cursor } });
  return response.data.data;
};

export const getPostById = async (id: string): Promise<Post> => {
  const response = await api.get(`/posts/${id}`);
  return response.data.data;
};

export const createPost = async (data: CreatePostData): Promise<Post> => {
  const response = await api.post('/posts', data);
  return response.data.data;
};

export const deletePost = async (id: string): Promise<void> => {
  await api.delete(`/posts/${id}`);
};

export const uploadMedia = async (uri: string, type: 'image' | 'video'): Promise<{ url: string, thumbnailUrl?: string }> => {
  const fileInfo = await FileSystem.getInfoAsync(uri);
  if (!fileInfo.exists) throw new Error('Dosya bulunamadı');

  const formData = new FormData();
  const filename = uri.split('/').pop() || 'upload.jpg';
  
  // React Native FormData gereksinimleri
  formData.append(type as string, {
    uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
    name: filename,
    type: type === 'image' ? 'image/jpeg' : 'video/mp4',
  } as any);

  try {
    const endpoint = type === 'image' ? '/upload/image' : '/upload/video';
    const response = await api.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return {
      url: response.data.data.url,
      thumbnailUrl: response.data.data.thumbnailUrl
    };
  } catch (error) {
    console.error('Upload Error:', error);
    throw error;
  }
};
