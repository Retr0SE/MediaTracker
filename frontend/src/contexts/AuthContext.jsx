import { createContext, useCallback, useContext, useState } from 'react';
import { API_BASE_URL, STORAGE_KEYS } from '@/constants';

const AuthContext = createContext();

let refreshPromise = null;

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN));
  const [refreshToken, setRefreshToken] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
  );

  const login = useCallback((access, refresh) => {
    setToken(access);
    setRefreshToken(refresh);
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, access);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh);
  }, []);

  const logout = useCallback(async (revokeOnServer = true) => {
    const access = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const refresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    setToken(null);
    setRefreshToken(null);

    if (revokeOnServer && refresh) {
      try {
        await fetch(`${API_BASE_URL}/api/users/logout/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(access ? { Authorization: `Bearer ${access}` } : {}),
          },
          body: JSON.stringify({ refresh }),
        });
      } catch {
        // Ігноруємо мережеву помилку: локальну сесію вже очищено
      }
    }
  }, []);

  const isAuthenticated = Boolean(token);

  const authFetch = useCallback(
    async (url, options = {}) => {
      let currentToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const fullURL = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;

      let response = await fetch(fullURL, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${currentToken}`,
        },
      });

      if (response.status === 401) {
        const storedRefresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
        if (!storedRefresh) {
          logout(false);
          window.location.href = '/login';
          return response;
        }

        if (!refreshPromise) {
          refreshPromise = fetch(`${API_BASE_URL}/api/token/refresh/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh: storedRefresh }),
          })
            .then(async (res) => {
              if (!res.ok) throw new Error('Refresh failed');
              const data = await res.json();

              localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access);
              setToken(data.access);

              if (data.refresh) {
                localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh);
                setRefreshToken(data.refresh);
              }

              return data.access;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        try {
          currentToken = await refreshPromise;
          response = await fetch(fullURL, {
            ...options,
            headers: {
              ...options.headers,
              Authorization: `Bearer ${currentToken}`,
            },
          });
        } catch {
          logout(false);
          window.location.href = '/login';
        }
      }

      return response;
    },
    [logout]
  );

  return (
    <AuthContext.Provider value={{ token, refreshToken, isAuthenticated, login, logout, authFetch }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);