/**
 * Tipos e interfaces para la aplicación Idatgram
 */

// ============ Usuario ============
export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  profileImageUrl: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isVerified: boolean;
  isPrivate: boolean;
  website: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile extends User {
  isFollowing: boolean;
  isFollowedBy: boolean;
  mutualFollowersCount: number;
}

export interface UserFollow {
  followerId: string;
  followingId: string;
  createdAt: number;
}

// ============ Post ============
export interface Post {
  id: string;
  userId: string;
  caption: string;
  imageUrl: string;
  likesCount: number;
  commentsCount: number;
  location: string;
  createdAt: number;
  updatedAt: number;
}

export interface PostWithUser extends Post {
  user: User;
  isLiked: boolean;
  isSaved: boolean;
}

export interface PostLike {
  postId: string;
  userId: string;
  createdAt: number;
}

export interface SavedPost {
  postId: string;
  userId: string;
  createdAt: number;
}

// ============ Comentario ============
export interface Comment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  likesCount: number;
  repliesCount: number;
  parentCommentId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CommentWithUser extends Comment {
  user: User;
  isLiked: boolean;
  replies?: CommentWithUser[];
}

export interface CommentLike {
  commentId: string;
  userId: string;
  createdAt: number;
}

// ============ Historia ============
export interface Story {
  id: string;
  userId: string;
  imageUrl: string;
  text: string;
  backgroundColor: string;
  textColor: string;
  viewsCount: number;
  expiresAt: number;
  createdAt: number;
}

export interface StoryWithUser extends Story {
  user: User;
  isViewed: boolean;
  isExpired: boolean;
}

export interface UserStories {
  user: User;
  stories: Story[];
  hasUnviewedStories: boolean;
}

export interface StoryView {
  storyId: string;
  viewerId: string;
  viewedAt: number;
}

// ============ Notificación ============
export interface Notification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'follow' | 'mention';
  fromUserId: string;
  postId?: string;
  commentId?: string;
  text: string;
  isRead: boolean;
  createdAt: number;
}

// ============ Autenticación ============
export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

// ============ Estados UI ============
export interface PostsState {
  posts: PostWithUser[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  page: number;
}

export interface StoriesState {
  stories: UserStories[];
  isLoading: boolean;
  error: string | null;
}

export interface UserProfileState {
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  posts: Post[];
}

export interface SearchState {
  query: string;
  results: User[];
  isLoading: boolean;
  error: string | null;
}

export interface ActivityState {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  unreadCount: number;
}
