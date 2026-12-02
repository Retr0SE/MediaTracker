import api from '@/services/api';
import { API_BASE_URL } from '@/constants';

export type MediaType = 'movie' | 'series' | 'anime' | 'book';
export type WatchStatus = 'planned' | 'in_progress' | 'completed' | 'dropped';

export interface MediaItemRecord {
  id: number;
  title: string;
  media_type: MediaType;
  imdb_id?: string | null;
  poster_url?: string | null;
  release_year?: number | string | null;
  genre?: string | null;
  runtime?: string | number | null;
  seasons?: number | null;
  imdb_rating?: string | number | null;
  director?: string | null;
  actors?: string | null;
  country?: string | null;
  language?: string | null;
  awards?: string | null;
  description?: string | null;
}

export interface UserMediaRecord {
  id: number;
  media_item: MediaItemRecord;
  status: WatchStatus;
  status_display?: string;
  score: number | null;
  review: string | null;
}

export interface PaginatedMediaResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: UserMediaRecord[];
}

export interface MyListQueryParams {
  page?: number;
  status?: WatchStatus;
  media_item__media_type?: MediaType;
  ordering?: string;
  search?: string;
}

export interface AddMediaPayload {
  title: string;
  media_type: MediaType;
  imdb_id?: string;
  release_year?: number;
  genre?: string;
  poster_url?: string;
  description?: string;
  status?: WatchStatus;
  score?: number | null;
  review?: string;
}

export interface CatalogSearchItem{
    Title: string;
    Year: string;
    imdbID: string;
    Type: string;
    Poster: string;
}

export interface UpdateMediaPayload {
  status?: WatchStatus;
  score?: number | null;
  review?: string;
}

export interface UserProfileRecord {
  id?: number;
  username: string;
  email?: string;
  avatar?: string | null;
  year_joined?: number;
}

export interface ProfileStatsResponse {
  stats?: {
    total?: number;
    completed?: number;
    avg_score?: number;
    [key: string]: number | undefined;
  };
  achievements_data?: {
    written_reviews?: number;
    planned_count?: number;
    tens_count?: number;
    series_completed?: number;
    dropped_count?: number;
    [key: string]: number | undefined;
  };
  chart_data?: Array<{
    id: string | number;
    label: string;
    value: number;
    color: string;
  }>;
  total_genre_tags?: number;
}

export interface TopMediaStat {
  id?: number;
  media_id?: number;
  title: string;
  media_type?: MediaType;
  poster_url?: string | null;
  avg_score?: number | string | null;
  average_score?: number | string | null;
  users_count?: number;
  total_users?: number;
  entries_count?: number;
  count?: number;
}

export function resolvePosterUrl(url?: string | null): string {
  if (!url || url === 'N/A') return 'https://placehold.co/400x600?text=No+Poster';
  if (url.startsWith('file://') || url.includes(':\\')) {
    return 'https://placehold.co/400x600?text=Path+Error';
  }
  if (url.startsWith('/')) {
    return `${API_BASE_URL}${url}`;
  }
  if (!url.startsWith('http')) {
    if (url.startsWith('MV5')) {
      return `https://m.media-amazon.com/images/M/${url}`;
    }
    return 'https://placehold.co/400x600?text=Invalid+URL';
  }
  return url;
}

export const mediaService = {
  getMyList: async (params: MyListQueryParams = {}): Promise<PaginatedMediaResponse> => {
    const { data } = await api.get<PaginatedMediaResponse | UserMediaRecord[]>('/my-list/', {
      params,
    });
    if (Array.isArray(data)) {
      return { count: data.length, next: null, previous: null, results: data };
    }
    return data;
  },

  getMyListItem: async (id: number | string): Promise<UserMediaRecord> => {
    const { data } = await api.get<UserMediaRecord>(`/my-list/${id}/`);
    return data;
  },

  addMedia: async (payload: AddMediaPayload) => {
    const { data } = await api.post('/add/', payload);
    return data;
  },

 searchCatalog: async (q: string): Promise<CatalogSearchItem[]> => {
    const {data} = await api.get<CatalogSearchItem[]>('/catalog/search/', {
        params: { q },
    })
    return Array.isArray(data) ? data : [];
 },

  updateMedia: async (id: number | string, payload: UpdateMediaPayload) => {
    const { data } = await api.patch<UserMediaRecord>(`/update/${id}/`, payload);
    return data;
  },

  deleteMedia: async (id: number | string): Promise<void> => {
    await api.delete(`/delete/${id}/`);
  },

  getProfile: async (): Promise<UserProfileRecord> => {
    const { data } = await api.get<UserProfileRecord>('/users/profile/');
    return data;
  },

  getProfileStats: async (): Promise<ProfileStatsResponse> => {
    const { data } = await api.get<ProfileStatsResponse>('/users/profile/stats/');
    return data;
  },

  getTopStats: async (): Promise<TopMediaStat[]> => {
    const { data } = await api.get<TopMediaStat[] | { results: TopMediaStat[] }>('/stats/top/');
    return Array.isArray(data) ? data : (data.results ?? []);
  },
};