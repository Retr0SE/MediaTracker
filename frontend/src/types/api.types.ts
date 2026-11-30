export type UserRole = 'USER' | 'MODERATOR' | 'ADMIN';
export type MediaType = 'movie' | 'series' | 'anime' | 'book';
export type MediaStatus = 'planned' | 'in_progress' | 'completed' | 'dropped';
export type NotificationType = 'NEW_FOLLOWER' | 'MEDIA_UPDATE' | 'SYSTEM';
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  avatar?: string | null;
  bio?: string | null;
  date_joined?: string;
}

export interface AuthTokens {
  access: string;
  refresh?: string;
}

export interface MediaItem {
  id: number;
  title: string;
  media_type: MediaType;
  genre: string | null;
  imdb_id: string | null;
  imdb_rating: string | null;
  description: string | null;
  release_year: string | null;
  poster_url: string | null;
  seasons: number | null;
  runtime: number | null;
  director: string | null;
  actors: string | null;
  awards: string | null;
  country: string | null;
  language: string | null;
}

export interface UserMedia {
  id: number;
  media_item: MediaItem;
  status: MediaStatus;
  score: number | null;
  review: string | null;
  added_at: string;
  updated_at: string;
}

export interface MediaStatsItem {
  media_item_id: number;
  title: string;
  media_type: MediaType;
  trackers_count: number;
  avg_user_score: number | null;
  completed_count: number;
}

export interface NotificationItem {
  id: number;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  payload: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// Стандартний формат пагінації Django REST Framework
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  checks: {
    database: string;
    redis: string;
  };
}

export interface ApiError {
  detail?: string;
  error?: string;
  message?: string;
  [field: string]: unknown;
}