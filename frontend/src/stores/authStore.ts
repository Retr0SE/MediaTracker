import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { API_BASE_URL } from '@/constants';
import type { UserRole } from '@/types/api.types';

export interface AuthUser {
  id?: number;
  username: string;
  email?: string;
  role?: UserRole;
  avatar?: string | null;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (accessToken: string, refreshToken: string, user?: AuthUser | null) => void;
  setTokens: (accessToken: string, refreshToken?: string) => void;
  setUser: (user: AuthUser | null) => void;
  logout: (revokeOnServer?: boolean) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,

      login: (accessToken, refreshToken, user) =>
        set((state) => ({
          accessToken,
          refreshToken,
          user: user !== undefined ? user : state.user,
        })),

      setTokens: (accessToken, refreshToken) =>
        set((state) => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
        })),

      setUser: (user) => set({ user }),

      logout: async (revokeOnServer = true) => {
        const { accessToken, refreshToken } = get();
        set({ user: null, accessToken: null, refreshToken: null });

        if (revokeOnServer && refreshToken) {
          try {
            await fetch(`${API_BASE_URL}/api/users/logout/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
              },
              body: JSON.stringify({ refresh: refreshToken }),
            });
          } catch {
            
          }
        }
      },
    }),
    { name: 'auth-storage' }
  )
);