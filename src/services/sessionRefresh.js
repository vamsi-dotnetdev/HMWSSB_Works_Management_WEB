// Keeps an active user signed in: shortly before the login token runs out, ask the API for a new one.
// Only after recent activity (a click or key press), so a computer left idle is signed out.
import axios from 'axios';

const KEY = 'works_token';
const RECENT_ACTIVITY_MS = 5 * 60 * 1000;
let inflight = null;
let lastUserActivityAt = Date.now();

export function markSessionActivity() {
  lastUserActivityAt = Date.now();
}

const expiryMs = (t) => {
  try {
    const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(p + '='.repeat((4 - (p.length % 4)) % 4))).exp * 1000;
  } catch { return 0; }
};

export async function refreshIfNeeded(baseURL) {
  const token = window.localStorage.getItem(KEY);
  if (!token) return;

  const left = expiryMs(token) - Date.now();
  if (left <= 0 || left > 5 * 60 * 1000 || Date.now() - lastUserActivityAt > RECENT_ACTIVITY_MS) return;

  if (!inflight) {
    const refreshUrl = `${String(baseURL).replace(/\/+$/, '')}/session/refresh`;
    inflight = axios.post(refreshUrl, null, { headers: { Authorization: `Bearer ${token}` }, timeout: 30000 })
      .then((r) => {
        const nt = r.data?.data?.token;
        if (nt) window.localStorage.setItem(KEY, nt);
      })
      .catch(() => { /* the request that follows will get a 401 if the session is really over */ })
      .finally(() => { inflight = null; });
  }
  await inflight;
}