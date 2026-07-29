import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as apiSvc from '../services/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'cg-token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    apiSvc
      .me()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await apiSvc.login({ email, password });
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await apiSvc.register(data);
    if (res.token) {
      localStorage.setItem(TOKEN_KEY, res.token);
      setUser(res.user);
    }
    return res;
  }, []);

  const updateProfile = useCallback(async (data) => {
    const updated = await apiSvc.updateProfile(data);
    setUser(updated);
    return updated;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin: !!user?.isAdmin,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
