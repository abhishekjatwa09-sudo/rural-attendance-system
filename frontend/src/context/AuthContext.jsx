import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axiosClient from '../api/axiosClient';
import { cacheRosterForOffline } from '../offline/syncEngine';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ras_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('ras_token'));
  const [loading, setLoading] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('ras_token') || !navigator.onLine) return;
    try {
      const res = await axiosClient.get('/auth/profile');
      setUser(res.data);
      localStorage.setItem('ras_user', JSON.stringify(res.data));
      setSessionExpired(false);
    } catch (err) {
      // Keep cached user when offline or transient network error
      if (err.response?.status === 401) {
        setSessionExpired(true);
      }
    }
  }, []);

  useEffect(() => {
    if (token && navigator.onLine) {
      refreshProfile();
      cacheRosterForOffline().catch(() => {});
    }
  }, [token, refreshProfile]);

  useEffect(() => {
    const onExpired = () => setSessionExpired(true);
    window.addEventListener('ras:auth-expired', onExpired);
    return () => window.removeEventListener('ras:auth-expired', onExpired);
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/login', { username, password });
      const { token: newToken, user: userData } = res.data;
      localStorage.setItem('ras_token', newToken);
      localStorage.setItem('ras_user', JSON.stringify(userData));
      setToken(newToken);
      setUser(userData);
      setSessionExpired(false);
      // Pre-cache classes & students into IndexedDB for offline usage
      cacheRosterForOffline().catch(() => {});
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (navigator.onLine && localStorage.getItem('ras_token')) {
        await axiosClient.post('/auth/logout').catch(() => {});
      }
    } finally {
      localStorage.removeItem('ras_token');
      localStorage.removeItem('ras_user');
      setToken(null);
      setUser(null);
      setSessionExpired(false);
    }
  };

  const updateLocalUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('ras_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'ADMIN',
        isTeacher: user?.role === 'TEACHER',
        sessionExpired,
        login,
        logout,
        refreshProfile,
        updateLocalUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
