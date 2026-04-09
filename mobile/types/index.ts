export type ArtCategory =
  | 'MUZIK'
  | 'TIYATRO'
  | 'RESIM'
  | 'DANS'
  | 'EDEBIYAT'
  | 'FOTOGRAF'
  | 'DIGER';

export interface User {
  id: string;
  email?: string;
  username: string;
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  createdAt?: string;
}

export interface UserProfile extends User {
  phone?: string;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  isFollowing?: boolean;
  isOwnProfile?: boolean;
  artCategories?: ArtCategory[];
  stats?: {
    postCount: number;
    followerCount: number;
    followingCount: number;
  };
}

export interface Post {
  id: string;
  userId: string;
  category: ArtCategory;
  title: string;
  description?: string;
  mediaUrls: string[];
  thumbnailUrl?: string;
  mediaType: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  isLiked?: boolean;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CreatePostData {
  title: string;
  description?: string;
  category: ArtCategory;
  mediaUrls: string[];
  thumbnailUrl?: string;
  mediaType?: 'image' | 'video';
}

export interface UploadResult {
  url: string;
  publicId: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  thumbnailUrl?: string;
  mediaType: 'image' | 'video';
}

// Kategori metadata
export const CATEGORIES: Array<{
  value: ArtCategory;
  label: string;
  icon: string;
  color: string;
}> = [
  { value: 'MUZIK', label: 'Müzik', icon: '🎵', color: '#8E44AD' },
  { value: 'TIYATRO', label: 'Tiyatro', icon: '🎭', color: '#E74C3C' },
  { value: 'RESIM', label: 'Resim', icon: '🎨', color: '#3498DB' },
  { value: 'DANS', label: 'Dans', icon: '💃', color: '#E67E22' },
  { value: 'EDEBIYAT', label: 'Edebiyat', icon: '📝', color: '#27AE60' },
  { value: 'FOTOGRAF', label: 'Fotoğraf', icon: '📷', color: '#1ABC9C' },
  { value: 'DIGER', label: 'Diğer', icon: '✨', color: '#95A5A6' },
];
