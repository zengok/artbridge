import api from './api';
import { Post, PaginatedResponse, CreatePostData, UploadResult } from '../types';

export const postService = {
  // Fotoğraf yükle — POST /upload/photo  (field: "photo")
  // Video upload için video.service kullanın
  async uploadMedia(
    uri: string,
    type: 'image' | 'video' = 'image'
  ): Promise<UploadResult> {
    if (type === 'video') {
      throw new Error('Video yüklemek için video.service kullanın')
    }

    const formData = new FormData()

    // URI'den dosya adı ve mime tipi çıkar
    const filename = uri.split('/').pop() || `photo_${Date.now()}.jpg`
    const match = /\.(\w+)$/.exec(filename)
    const ext = match ? match[1].toLowerCase() : 'jpg'
    // JPEG için 'jpeg' mime tipi gerekli; diğerleri olduğu gibi
    const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`

    formData.append('photo', {
      uri,
      name: filename,
      type: mimeType,
    } as any)

    const response = await api.post('/upload/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })

    return response.data.data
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

  // Paylaş — DB'ye Share kaydı oluşturur
  async sharePost(postId: string): Promise<{ shareCount: number }> {
    const response = await api.post(`/posts/${postId}/share`);
    return response.data.data;
  },

  // Kaydet / Kaydı kaldır (toggle) — DB'ye SavedPost kaydı
  async toggleSave(postId: string): Promise<{ saved: boolean }> {
    const response = await api.post(`/posts/${postId}/save`);
    return response.data.data;
  },

  // Kaydedilmiş gönderiler
  async getSavedPosts(cursor?: string): Promise<PaginatedResponse<Post>> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/posts/saved?${params}`);
    return response.data.data;
  },

  // Gönderi görüntüleme sayısını artır
  async incrementView(postId: string): Promise<void> {
    await api.post(`/posts/${postId}/view`).catch(() => {});
  },

  // Reels feed
  async getReels(
    cursor?: string,
    limit: number = 15
  ): Promise<{ data: Post[]; nextCursor: string | null; hasMore: boolean }> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());
    const response = await api.get(`/posts/reels?${params.toString()}`);
    return response.data.data;
  },

  // Gönderi güncelle
  async updatePost(
    postId: string,
    data: { title?: string; description?: string; category?: string }
  ): Promise<Post> {
    const response = await api.patch(`/posts/${postId}`, data);
    return response.data.data.post;
  },

  // Gönderi ara (backend search)
  async searchPosts(
    query: string,
    category?: string,
    cursor?: string
  ): Promise<{ items: Post[]; data?: Post[]; nextCursor: string | null; hasMore: boolean }> {
    const params = new URLSearchParams();
    params.append('q', query);
    if (category) params.append('category', category);
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/posts/search?${params.toString()}`);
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
