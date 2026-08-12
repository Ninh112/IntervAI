import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { clearAuth, getStoredToken, getStoredUser, storeAuth } from './storage';

const BACKEND_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [booting, setBooting] = useState(true);

  const applyAuth = useCallback((nextToken, nextUser) => {
    storeAuth(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setToken('');
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    const existingToken = getStoredToken();
    if (!existingToken || !nextUser) return;
    storeAuth(existingToken, nextUser);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    const boot = async () => {
      const existingToken = getStoredToken();
      if (!existingToken) {
        setBooting(false);
        return;
      }

      try {
        const response = await axios.get(`${BACKEND_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${existingToken}` },
        });
        const nextUser = response.data?.data?.user;
        if (!nextUser) {
          throw new Error('Invalid auth response');
        }
        applyAuth(existingToken, nextUser);
      } catch {
        logout();
      } finally {
        setBooting(false);
      }
    };

    void boot();
  }, [applyAuth, logout]);

  const register = useCallback(
    async ({ name, email, password }) => {
      const response = await axios.post(`${BACKEND_URL}/api/auth/register`, {
        name,
        email,
        password,
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Registration failed.');
      }
      applyAuth(response.data.data.token, response.data.data.user);
      return response.data.data.user;
    },
    [applyAuth]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const response = await axios.post(`${BACKEND_URL}/api/auth/login`, {
        email,
        password,
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Login failed.');
      }
      applyAuth(response.data.data.token, response.data.data.user);
      return response.data.data.user;
    },
    [applyAuth]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      booting,
      login,
      register,
      logout,
      updateUser,
    }),
    [token, user, booting, login, register, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
