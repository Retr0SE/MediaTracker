export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'KINEMIO';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access',
  REFRESH_TOKEN: 'refresh',
  THEME: 'theme',
} as const;

export const MEDIA_TYPE_LABELS = {
  movie: 'Фільм',
  series: 'Серіал',
  anime: 'Аніме',
  book: 'Книга',
} as const;

export const MEDIA_STATUS_LABELS = {
  planned: 'Заплановано',
  in_progress: 'Переглядаю',
  completed: 'Переглянуто',
  dropped: 'Покинуто',
} as const;