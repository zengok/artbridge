import api from './api';
import { Post, PaginatedResponse, CreatePostData, UploadResult } from '../types';

export const postService = {
  // Medya yükle
  async uploadMedia(
    uri: string,
    type: 'image' | 'video' = 'image'
  ): Promise<UploadResult> {
    const formData = new FormData();
    
    // URI'den dosya adı ve uzantı al
    const filename = uri.split('/').pop() || `upload_${Date.now()}`;
    const match = /\.(\w+)$/.exec(filename);
    const ext = match ? match[1] : type === 'video' ? 'mp4' : 'jpg';
    
    const mimeType = type === 'video' 
      ? `video/${ext}` 
      : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    
    formData.append('media', {
      uri,
      name: filename,
      type: mimeType,
    } as any);
    
    const response = await api.post('/upload/media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 60 saniye
    });
    
    return response.data.data;
  },
  
  // Gönderi oluştur
  async createPost(data: CreatePostData): Promise<Post> {
    const response = await api.post('/posts', data);
    return response.data.data.post;
  },
  
  // Feed
  async getFeed(cursor?: string, limit: number = 20): Promise<PaginatedResponse<Post>> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());
    
    const response = await api.get(`/posts/feed?${params.toString()}`);
    return response.data.data;
  },
  
  // Keşfet
  async getExplore(
    category?: string,
    cursor?: string,
    limit: number = 20
  ): Promise<PaginatedResponse<Post>> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());
    
    const response = await api.get(`/posts/explore?${params.toString()}`);
    return response.data.data;
  },
  
  // Tekil gönderi
  async getPostById(id: string): Promise<Post> {
    const response = await api.get(`/posts/${id}`);
    return response.data.data.post;
  },
  
  // Gönderi sil
  async deletePost(id: string): Promise<void> {
    await api.delete(`/posts/${id}`);
  },

  // Beğeni toggle
  async toggleLike(postId: string): Promise<{ liked: boolean; likeCount: number }> {
    const response = await api.post(`/posts/${postId}/like`);
    return response.data.data;
  },

  // Yorum oluştur
  async createComment(postId: string, content: string, parentId?: string): Promise<any> {
    const response = await api.post(`/posts/${postId}/comments`, {
      content,
      parentId,
    });
    return response.data.data.comment;
  },

  // Yorumları getir
  async getComments(postId: string, cursor?: string): Promise<any> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/posts/${postId}/comments?${params}`);
    return response.data.data;
  },

  // Yorum sil
  async deleteComment(commentId: string): Promise<void> {
    await api.delete(`/posts/comments/${commentId}`);
  },
  
  // Kullanıcının gönderileri
  async getUserPosts(
    userId: string,
    cursor?: string,
    limit: number = 20
  ): Promise<PaginatedResponse<Post>> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());
    
    const response = await api.get(`/users/${userId}/posts?${params.toString()}`);
    return response.data.data;
  },
};

// Named exports for convenience
export const uploadMedia = postService.uploadMedia.bind(postService);
export const createPost = postService.createPost.bind(postService);
export const getFeed = postService.getFeed.bind(postService);
export const getExplore = postService.getExplore.bind(postService);
export const getPostById = postService.getPostById.bind(postService);
export const deletePost = postService.deletePost.bind(postService);
export const getUserPosts = postService.getUserPosts.bind(postService);

export default postService;
