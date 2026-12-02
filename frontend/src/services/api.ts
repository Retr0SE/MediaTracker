import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/constants';
import { useAuthStore } from '@/stores/authStore';
import type { ApiError, AuthTokens } from '@/types/api.types';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) {
      await useAuthStore.getState().logout(false)
      throw new Error('Refresh token is missing')
    }
    
    refreshPromise = axios
      .post<AuthTokens>(`${API_BASE_URL}/api/token/refresh/`, {refresh: refreshToken})
      .then(({ data }) => {
        useAuthStore.getState().setTokens(data.access, data.refresh);
        return data.access
      })
      .catch(async (err) => {
        await useAuthStore.getState().logout(false);
        throw err
      })
      .finally(() => {
        refreshPromise = null;
      })
  }

  return refreshPromise;
}

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/token/')
    ) {
      originalRequest._retry = true;
      try{
      const newAccess = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newAccess}`
      return api(originalRequest)
    } catch {
      return Promise.reject(error)
    }
  }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown, fallback = 'Виникла помилка запиту'): string {
  if (axios.isAxiosError<ApiError>(error)) {
    const data = error.response?.data;
    return data?.detail || data?.error || data?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export default api;