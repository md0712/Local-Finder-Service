import React, { createContext, useState, useEffect, useCallback } from 'react';
import { auth } from '../firebase';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      setUser(null);
      setProviderProfile(null);
      setToken(null);
      setLoading(false);
      return;
    }
    try {
      const [idToken, data] = await Promise.all([fbUser.getIdToken(), authService.getMe()]);
      const status =
        data.user?.accountStatus || (data.user?.isActive === false ? 'suspended' : 'active');
      if (data.user?.isDeleted || status !== 'active') {
        await authService.logout();
        setUser(null);
        setProviderProfile(null);
        setToken(null);
      } else {
        setToken(idToken);
        setUser(data.user);
        setProviderProfile(data.providerProfile || null);
      }
    } catch {
      setUser(null);
      setProviderProfile(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = authService.onAuthChange(async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setProviderProfile(null);
        setToken(null);
        setLoading(false);
        return;
      }
      await loadUser();
    });
    return () => unsubscribe();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    return data;
  };

  const setAuthFromResponse = async (data) => {
    setToken(data.token || null);
    setUser(data.user || null);
    setProviderProfile(data.providerProfile || null);
  };

  const logout = async () => {
    await authService.logout().catch(() => {});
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
