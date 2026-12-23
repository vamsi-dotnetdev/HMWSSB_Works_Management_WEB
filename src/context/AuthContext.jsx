// Login state for the whole app (same method as the MDMS web app).
// The token, the user and the user's menus are kept in localStorage, so a page refresh stays signed in.

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { post, apiError, TOKEN_KEY, USER_KEY, MENUS_KEY, clearSessionStorage } from '../services/APIServices.js';
import { API_ENDPOINTS } from '../services/ServiceURLs.js';

const AuthContext = createContext(null);

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readJSON(USER_KEY) : null));
  const [menus, setMenus] = useState(() => readJSON(MENUS_KEY) || []);

  // Save a successful login answer (token + user + menus)
  const persistSession = useCallback((payload) => {
    const nextUser = payload.user ?? null;
    const nextMenus = Array.isArray(payload.menus) ? payload.menus : [];
    localStorage.setItem(TOKEN_KEY, payload.token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    localStorage.setItem(MENUS_KEY, JSON.stringify(nextMenus));
    setToken(payload.token);
    setUser(nextUser);
    setMenus(nextMenus);
    return { user: nextUser, menus: nextMenus };
  }, []);

  // ------------------------------------------------------------------
  // Login with user ID + password (in the body) and the role chosen on the
  // login page (?roleKey=GM). The API checks the role and gives the token
  // in this one call.
  // ------------------------------------------------------------------
  const login = useCallback(async (username, password, roleKey) => {
    try {
      const response = await post(API_ENDPOINTS.LOGIN + '?roleKey=' + encodeURIComponent(roleKey || ''), { username, password });
      const payload = response?.data ?? {};
      if (response?.status === false || !payload.token) {
        return { ok: false, error: response?.message || 'Invalid user ID or password.' };
      }
      return { ok: true, ...persistSession(payload) };
    } catch (err) {
      return { ok: false, error: apiError(err, 'Login failed. Please try again.') };
    }
  }, [persistSession]);

  const logout = useCallback(() => {
    clearSessionStorage();
    setToken(null);
    setUser(null);
    setMenus([]);
  }, []);

  const value = useMemo(
    () => ({ user, token, menus, isLoggedIn: !!token && !!user, login, logout }),
    [user, token, menus, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}