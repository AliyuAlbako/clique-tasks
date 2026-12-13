
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import api, { refreshAccessToken } from '../services/api';
import { tokenStore } from '../services/tokenStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const response = await api.get('/api/auth/me');
    setUser(response.data);
    return response.data;
  }, []);

  const login = async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);

    tokenStore.set(response.data.access_token);

    try {
      await loadCurrentUser();
    } catch (error) {
      tokenStore.clear();
      throw error;
    }
  };

  const register = async (details) => {
    await api.post('/api/auth/register', details);

    const identifier = details.email || details.username;

    await login({
      identifier,
      password: details.password,
    });
  };

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        await refreshAccessToken();

        const response = await api.get('/api/auth/me');

        if (active) {
          setUser(response.data);
        }
      } catch {
        tokenStore.clear();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const handleLogout = () => {
      tokenStore.clear();
      setUser(null);
    };

    window.addEventListener('auth:logout', handleLogout);

    restoreSession();

    return () => {
      active = false;
      window.removeEventListener('auth:logout', handleLogout);
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
