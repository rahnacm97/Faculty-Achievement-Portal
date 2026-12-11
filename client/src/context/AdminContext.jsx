import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminApi } from '../services/api';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('fap_admin_token') || '');
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem('fap_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const logout = useCallback(() => {
    localStorage.removeItem('fap_admin_token');
    localStorage.removeItem('fap_admin_user');
    setToken('');
    setAdmin(null);
  }, []);

  const verifyAuth = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await adminApi.get('/auth/me');
      setAdmin(data.admin);
      localStorage.setItem('fap_admin_user', JSON.stringify(data.admin));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    verifyAuth();
  }, [verifyAuth]);

  const login = async (email, password) => {
    const { data } = await adminApi.post('/auth/login', { email, password });
    localStorage.setItem('fap_admin_token', data.token);
    localStorage.setItem('fap_admin_user', JSON.stringify(data.admin));
    setToken(data.token);
    setAdmin(data.admin);
    return data.admin;
  };

  return (
    <AdminContext.Provider
      value={{
        token,
        admin,
        loading,
        isAuthenticated: Boolean(token && admin),
        login,
        logout,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}

