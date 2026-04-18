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

export type VideoStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED'

export interface Post {
  id: string;
  userId: string;
  category: ArtCategory;
  title: string;
  description?: string;
  mediaUrls: string[];
  thumbnailUrl?: string;
  mediaType: 'image' | 'video';
  contentType?: 'POST' | 'REEL';
  // Video metadata
  videoDuration?: number;
  videoWidth?: number;
  videoHeight?: number;
  videoAspectRatio?: string;
  audioEnabled?: boolean;
  processingStatus?: VideoStatus;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount?: number;
  isLiked?: boolean;
  isSaved?: boolean;
  createdAt: string;
  updatedAt: string;
  user: User;
}

// Video yükleme iş akışı için tipler
export interface VideoUploadState {
  step: 'idle' | 'selecting' | 'editing' | 'uploading' | 'confirming' | 'done' | 'error'
  uri?: string
  mimeType?: string
  fileSizeBytes?: number
  durationSeconds?: number
  width?: number
  height?: number
  // Düzenleyici state
  audioEnabled: boolean
  trimStart: number   // saniye
  trimEnd?: number    // saniye (undefined = video sonu)
  aspectRatio?: string
  // Upload state
  uploadJobId?: string
  uploadUrl?: string
  publicUrl?: string
  uploadProgress: number
  errorMessage?: string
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
  thumbnailUrl?: string;
  // Opsiyonel genişletilmiş alanlar (S3/Cloudinary)
  publicId?: string;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
  mediaType?: 'image' | 'video';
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
