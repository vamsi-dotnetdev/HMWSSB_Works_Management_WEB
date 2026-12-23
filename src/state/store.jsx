// App-wide state: one React context.
// update(fn) clones the state, lets fn change the copy, then the change is saved to the database
// through the API (see services/storageService.js). Pages use S and update() exactly as before.

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { notifications } from '../lib/notify.js';
import { buildState, sampleData } from './buildState.js';
import { useAuth } from '../context/AuthContext.jsx';
import { apiError } from '../services/APIServices.js';
import {
  loadWorks, syncWorks, syncOnUnload, resetWorks,
  versionsOf, snapshotOf, diffOf, applyVersions,
} from '../services/storageService.js';

const Ctx = createContext(null);

const SAVE_DELAY_MS = 700;    // wait this long after the last change, then save
const RETRY_DELAY_MS = 5000;  // a failed save is tried again after this long

export function StoreProvider({ children }) {
  const auth = useAuth();
  const [S, setS] = useState(null);          // null until the works data is loaded
  const [loadErr, setLoadErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [modal, setModal] = useState(null);
  const [drill, setDrill] = useState(null); // drill-down panel (see components/Drill.jsx)
  const timer = useRef(null);

  // save bookkeeping (kept outside the state, so it is never saved itself)
  const base = useRef(null);       // what the database holds (as last loaded / saved)
  const versions = useRef({});     // record versions from the database
  const latest = useRef(null);     // the newest state
  const busy = useRef(false);      // a save is running
  const again = useRef(false);     // another change came in while saving
  const saveTimer = useRef(null);
  const loadSeq = useRef(0);

  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToastMsg(''), 3200); }, []);

  // ---------------------------------------------------------------- load
  const user = auth.isLoggedIn ? auth.user : null;
  const userKey = user ? user.id + ':' + user.roleId : '';

  const reload = useCallback(async () => {
    if (!user) return;
    const seq = ++loadSeq.current;
    setLoadErr('');
    try {
      const data = await loadWorks();
      if (seq !== loadSeq.current) return; // a newer load started meanwhile
      const s = buildState(data, user);
      versions.current = versionsOf(data);
      base.current = snapshotOf(s);
      latest.current = s;
      setS(s);
    } catch (e) {
      if (seq === loadSeq.current) setLoadErr(apiError(e, 'Could not load the works data.'));
    }
  }, [userKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    clearTimeout(saveTimer.current);
    base.current = null;
    latest.current = null;
    setS(null);
    if (user) reload();
  }, [userKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- save
  const save = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    const cur = latest.current;
    if (!cur || !base.current) return;
    const snap = snapshotOf(cur);
    const changes = diffOf(base.current, snap, versions.current, cur);
    if (!changes) return;

    busy.current = true;
    setSaving(true);
    try {
      const res = await syncWorks(changes);
      applyVersions(versions.current, res && res.versions, changes);
      base.current = snap;
    } catch (e) {
      const code = e?.response?.status;
      if (code === 409) {
        // someone else saved the same work first: load the latest data
        toast(apiError(e));
        await reload();
      } else if (code !== 401) {
        toast('Your last change is not saved yet – ' + apiError(e) + ' Trying again…');
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => save(), RETRY_DELAY_MS);
      }
    } finally {
      busy.current = false;
      setSaving(false);
      if (again.current) { again.current = false; save(); }
    }
  }, [reload, toast]);

  // save a short moment after every change
  useEffect(() => {
    if (!S || !base.current) return undefined;
    latest.current = S;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => save(), SAVE_DELAY_MS);
    return undefined;
  }, [S, save]);

  // closing or refreshing the page: send anything not saved yet
  useEffect(() => {
    const onUnload = () => {
      if (!latest.current || !base.current) return;
      const changes = diffOf(base.current, snapshotOf(latest.current), versions.current, latest.current);
      if (changes) syncOnUnload(changes);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  // save everything now (used before logout)
  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    for (let i = 0; i < 50 && busy.current; i++) await new Promise((r) => setTimeout(r, 100));
    await save();
  }, [save]);

  const update = useCallback(
    (fn) =>
      setS((prev) => {
        const n = structuredClone(prev);
        fn(n);

        // Clear read status when one of these conditions is resolved.
        // If the same condition occurs again, it can appear as unread.
        const tracked = (id) =>
          id.startsWith('missing-docs:') ||
          id.startsWith('unresolved-deviation:') ||
          id.startsWith('incident:');

        if (n.notifSeen?.some(tracked)) {
          const active = new Set(notifications({ ...n, role: 'Manager' }).map((x) => x.id));
          n.notifSeen = n.notifSeen.filter((id) => !tracked(id) || active.has(id));
        }

        return n;
      }),
    []
  );

  // A module selection changes only the view preference. Keep work data references stable.
  const selectModule = useCallback((module) => {
    setS((previous) => (previous.module === module ? previous : { ...previous, module }));
  }, []);

  // Logout: save what is left, then forget the login
  const logout = useCallback(async () => {
    try { await flush(); } catch (e) { /* the user is leaving anyway */ }
    auth.logout();
    window.location.hash = 'dashboard';
  }, [flush, auth]);

  // Admin: put the sample data back in the database, then load it
  const reset = useCallback(async () => {
    clearTimeout(saveTimer.current);
    await resetWorks(sampleData());
    await reload();
  }, [reload]);

  return (
    <Ctx.Provider value={{ S, update, selectModule, toast, toastMsg, modal, setModal, drill, setDrill, reset, reload, loadErr, saving, logout, flush }}>
      {children}
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
