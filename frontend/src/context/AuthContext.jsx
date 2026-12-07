import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('lsf_token'));
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const savedToken = localStorage.getItem('lsf_token');
    if (!savedToken) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.getMe();
      setUser(data.user);
      setProviderProfile(data.providerProfile || null);
    } catch {
      localStorage.removeItem('lsf_token');
      setToken(null);
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    localStorage.setItem('lsf_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await loadUser();
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('lsf_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await loadUser();
    return data;
  };

  const setAuthFromResponse = async (data) => {
    localStorage.setItem('lsf_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await loadUser();
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('lsf_token');
    setToken(null);
    setUser(null);
    setProviderProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        providerProfile,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadUser,
        setAuthFromResponse,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
