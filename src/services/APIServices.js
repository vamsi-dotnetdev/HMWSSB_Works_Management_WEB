// API services – the one axios instance every API call goes through (same method as the MDMS web app).
// It adds the login token to each request, refreshes the token before it runs out,
// and sends the user back to the login page when the API says the session is over (401).

import axios from 'axios';
import { refreshIfNeeded, markSessionActivity } from './sessionRefresh.js';

// ======================================================
// API BASE URL
// ======================================================
// 1. VITE_API_BASE_URL in a .env file wins (e.g. VITE_API_BASE_URL=http://172.16.0.246:5080/api)
// 2. otherwise: the API on port 5080 of the same machine that serves the website
const hostname = window.location.hostname;

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (hostname === 'localhost' || hostname === '127.0.0.1'
    ? 'http://localhost:5080/api'
    : `${window.location.protocol}//${hostname}:5080/api`);

export const TOKEN_KEY = 'works_token';
export const USER_KEY = 'works_user';
export const MENUS_KEY = 'works_menus';

export function clearSessionStorage() {
  [TOKEN_KEY, USER_KEY, MENUS_KEY].forEach((key) => localStorage.removeItem(key));
}

// ======================================================
// AXIOS INSTANCE
// ======================================================
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// any click or key press counts as activity, so an active user's token is refreshed
if (typeof window !== 'undefined') {
  ['click', 'keydown'].forEach((ev) => window.addEventListener(ev, markSessionActivity, { passive: true }));
}

// ======================================================
// REQUEST INTERCEPTOR
// ======================================================
api.interceptors.request.use(
  async (config) => {
    const requestUrl = String(config.url || '').toLowerCase();

    // Avoid the refresh call refreshing itself
    if (!requestUrl.includes('session/refresh')) {
      await refreshIfNeeded(api.defaults.baseURL);
    }

    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ======================================================
// RESPONSE INTERCEPTOR
// ======================================================
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error.config?.url || '').toLowerCase();
    const isLoginRequest = requestUrl.includes('/authentication/');
    const isRefreshRequest = requestUrl.includes('session/refresh');

    if (error.response?.status === 401 && !isLoginRequest && !isRefreshRequest) {
      clearSessionStorage();
      window.location.reload(); // no token -> the app shows the login page
    }
    return Promise.reject(error);
  }
);

// The message to show for a failed call: the API's own message when there is one
export function apiError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) return 'Cannot reach the server. Check that the API is running and try again.';
  return err.response.data?.message || err.response.data?.error || fallback;
}

// ======================================================
// COMMON API METHODS
// ======================================================
export const get = async (url, config = {}) => {
  const response = await api.get(url, config);
  return response.data;
};

export const post = async (url, data, config = {}) => {
  const response = await api.post(url, data, config);
  return response.data;
};

export const put = async (url, data, config = {}) => {
  const response = await api.put(url, data, config);
  return response.data;
};

export const del = async (url, config = {}) => {
  const response = await api.delete(url, config);
  return response.data;
};

export default api;
