// Storage service – the only place that loads and saves the works data. It now uses the API (database),
// not the browser's localStorage.
//
// How it works:
//  1. After login, loadWorks() gets everything in one call (GET api/works/load).
//  2. The app keeps working with one state object exactly as before (update(fn) in state/store.jsx).
//  3. After each change, diffOf() compares the state with what was last saved and builds a small list of
//     changes: only the works / requests / agencies that changed, the shared settings that changed and
//     this user's own screen state. syncWorks() sends that list (POST api/works/sync) – one transaction.
//  4. Each record has a version number. If another user saved the same record first, the API answers 409;
//     the store then reloads the latest data and tells the user.

import { get, post, API_BASE_URL, TOKEN_KEY } from './APIServices.js';
import { API_ENDPOINTS } from './ServiceURLs.js';
import { totalOf } from '../lib/estimate.js';

// Lists saved record by record (table in the database), keyed by "id"
export const ENTITY_KEYS = ['proposals'];

// Shared settings and masters – the same for every user (table works_settings)
export const SHARED_KEYS = ['statMaster', 'delegations', 'extra', 'events', 'perms', 'timeLimits', 'penaltyMaster', 'notif', 'published'];

// Never saved: the login session and role come from the login token; users come from the User API
const NOT_SAVED = ['session', 'role', 'users', 'requests', 'agencies'];

// Everything else is this user's own screen state (table works_user_prefs):
// language, module, the estimate being typed (draft), filters, selected work, notifications read ...
export const isPrefKey = (k) => !ENTITY_KEYS.includes(k) && !SHARED_KEYS.includes(k) && !NOT_SAVED.includes(k);

const str = (v) => JSON.stringify(v === undefined ? null : v);

// ---------------------------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------------------------

// Everything the app needs after login: { proposals, requests, agencies, settings, prefs }
export async function loadWorks() {
  const res = await get(API_ENDPOINTS.WORKS_LOAD);
  return res.data;
}

// Save a change list made by diffOf(). Returns { versions: { proposals: {id: v}, requests: {...}, agencies: {...} } }
export async function syncWorks(changes) {
  const res = await post(API_ENDPOINTS.WORKS_SYNC, changes);
  return res.data;
}

// Last-chance save while the page is closing (the browser keeps this request alive after the page is gone)
export function syncOnUnload(changes) {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    fetch(API_BASE_URL + API_ENDPOINTS.WORKS_SYNC, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(changes),
    });
  } catch (e) { /* nothing more can be done while the page closes */ }
}

// Admin only: replace all works data in the database with the sample data of the app
export async function resetWorks(sample) {
  const res = await post(API_ENDPOINTS.WORKS_RESET, sample);
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// Versions and change lists
// ---------------------------------------------------------------------------------------------

// { proposals: {id: version}, requests: {...}, agencies: {...} } from the load answer
export function versionsOf(data) {
  const v = {};
  ENTITY_KEYS.forEach((k) => { v[k] = Object.fromEntries((data[k] || []).map((x) => [x.id, x.version])); });
  return v;
}

// Text copy of everything that is saved, used to see what changed since the last save
export function snapshotOf(S) {
  const snap = { settings: {}, prefs: {} };
  ENTITY_KEYS.forEach((k) => {
    snap[k] = new Map((Array.isArray(S[k]) ? S[k] : []).filter((x) => x && x.id).map((x) => [x.id, str(x)]));
  });
  SHARED_KEYS.forEach((k) => { if (S[k] !== undefined) snap.settings[k] = str(S[k]); });
  Object.keys(S).filter(isPrefKey).forEach((k) => { snap.prefs[k] = str(S[k]); });
  return snap;
}

// The change list between the last saved snapshot (base) and now (snap). null when nothing changed.
export function diffOf(base, snap, versions, S) {
  const changes = {};
  let any = false;

  ENTITY_KEYS.forEach((k) => {
    const save = [];
    const remove = [];
    const ver = versions[k] || {};
    snap[k].forEach((json, id) => {
      if (base[k].get(id) === json) return;
      const data = JSON.parse(json);
      const item = { id, version: ver[id] ?? null, data };
      if (k === 'proposals') {
        try { item.total = Math.round(totalOf(data) * 100) / 100; } catch (e) { item.total = 0; }
      }
      save.push(item);
    });
    base[k].forEach((json, id) => {
      if (!snap[k].has(id)) remove.push({ id, version: ver[id] ?? null });
    });
    if (save.length || remove.length) { changes[k] = { save, remove }; any = true; }
  });

  const settings = {};
  Object.keys(snap.settings).forEach((k) => { if (base.settings[k] !== snap.settings[k]) settings[k] = S[k]; });
  if (Object.keys(settings).length) { changes.settings = settings; any = true; }

  const prefs = {};
  Object.keys(snap.prefs).forEach((k) => { if (base.prefs[k] !== snap.prefs[k]) prefs[k] = S[k] === undefined ? null : S[k]; });
  if (Object.keys(prefs).length) { changes.prefs = prefs; any = true; }

  return any ? changes : null;
}

// After a save: keep the new version numbers, forget the deleted records
export function applyVersions(versions, saved, changes) {
  ENTITY_KEYS.forEach((k) => {
    versions[k] = versions[k] || {};
    Object.assign(versions[k], (saved && saved[k]) || {});
    ((changes[k] && changes[k].remove) || []).forEach((r) => { delete versions[k][r.id]; });
  });
}
