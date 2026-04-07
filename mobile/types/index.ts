export type ArtCategory = 'MUZIK' | 'TIYATRO' | 'RESIM' | 'DANS' | 'EDEBIYAT' | 'FOTOGRAF' | 'DIGER';

export interface User {
  id: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  artCategories: ArtCategory[];
  isVerified: boolean;
}

export interface UserProfile extends User {
  stats: {
    postCount: number;
    followerCount: number;
    followingCount: number;
  };
  isFollowing: boolean;
  isOwnProfile: boolean;
}

export interface Post {
  id: string;
  user: User;
  category: ArtCategory;
  title: string;
  description?: string;
  mediaUrls: string[];
  thumbnailUrl?: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  isLiked: boolean;
  createdAt: string;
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
}
