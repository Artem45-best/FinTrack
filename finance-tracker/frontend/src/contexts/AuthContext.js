import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ft_token');
    if (token) {
      authApi.me()
        .then(u => {
          if (u.language) localStorage.setItem('ft_lang', u.language);
          setUser(u);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem('ft_token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  // ── Обычный вход ─────────────────────────────────────────────
  const login = async (email, password) => {
    const { token, user } = await authApi.login({ email, password });
    localStorage.setItem('ft_token', token);
    localStorage.setItem('ft_lang', user.language || 'en');
    setUser(user);
    return user;
  };

  // ── Обычная регистрация ──────────────────────────────────────
  const register = async (email, password, name, language) => {
    const lang = language || localStorage.getItem('ft_lang') || 'en';
    const { token, user } = await authApi.register({ email, password, name, language: lang });
    localStorage.setItem('ft_token', token);
    localStorage.setItem('ft_lang', user.language || lang);
    setUser(user);
    return user;
  };

  // ── Вход / регистрация через Google ─────────────────────────
  const loginWithGoogle = async (credential) => {
    const { token, user } = await authApi.googleAuth(credential);
    localStorage.setItem('ft_token', token);
    localStorage.setItem('ft_lang', user.language || 'ru');
    setUser(user);
    return user;
  };

  // ── Выход ────────────────────────────────────────────────────
  const logout = () => {
    localStorage.removeItem('ft_token');
    setUser(null);
  };

  const updateUser = (updates) => setUser(u => ({ ...u, ...updates }));

  return (
    <AuthContext.Provider value={{
      user, loading,
      login, register, loginWithGoogle, logout, updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);