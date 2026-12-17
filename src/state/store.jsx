// App-wide state: one React context.
// update(fn) clones the state, lets fn change the copy, then saves it.
// In production the proposal/request data would come from backend APIs instead of localStorage.

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { freshState, newDraft } from '../lib/seed.js';
import { addItem } from '../lib/estimate.js';
import { notifications } from '../lib/notify.js';
import { registerRequests } from '../lib/catalogue.js';
import { AGENCIES } from '../lib/masters.js'; // loads the SoR catalogue (3,311 entries) into the item master

import { loadState, saveState } from '../services/storageService.js';

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [S, setS] = useState(() => {
    const s = loadState() || freshState();
    s.lang = 'en';
    (s.extra || []).forEach(addItem);
    registerRequests(s.requests); // custom rates raised from estimates (OD / quotation)
    // saves made before sample proposals were flagged: the seeded IDs are WM/2026-27/0101 to 0116
    (s.proposals || []).forEach((p) => { if (p.sample === undefined && /^WM\/2026-27\/01(0[1-9]|1[0-6])$/.test(p.id)) p.sample = true; });
    // one-time switch to a blank new estimate (older saves held a sample work in the draft); saved proposals are untouched
    if (s.draftV !== 3) { s.draft = newDraft(); s.draft.stat = (s.statMaster || s.draft.stat).map((x) => ({ ...x })); s.estStep = 0; s.draftV = 3; }
    s.recentItems = s.recentItems || [];
    // selected module (Module I, II or III – see lib/modules.js); older saves start in Module I
    if (!['m1', 'm2', 'm3'].includes(s.module)) s.module = 'm1';
    // agency (contractor) master – editable copy of the starting list (Tendering & Contracts → Agencies)
    if (!Array.isArray(s.agencies)) s.agencies = AGENCIES.map((a) => ({ ...a, status: 'Active' }));
    return s;
  });
  const [toastMsg, setToastMsg] = useState('');
  const [modal, setModal] = useState(null);
  const [drill, setDrill] = useState(null); // drill-down panel (see components/Drill.jsx)
  const timer = useRef(null);

  useEffect(() => { saveState(S); }, [S]); // save after every change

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
        const active = new Set(
          notifications({ ...n, role: 'Manager' }).map((x) => x.id)
        );

        n.notifSeen = n.notifSeen.filter(
          (id) => !tracked(id) || active.has(id)
        );
      }

      return n;
    }),
  []
);
  // A module selection changes only the view preference. Keep work data references stable.
  const selectModule = useCallback((module) => {
    setS((previous) => previous.module === module ? previous : { ...previous, module });
  }, []);
  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToastMsg(''), 2600); }, []);
  const reset = useCallback(() => setS(freshState()), []);

  return <Ctx.Provider value={{ S, update, selectModule, toast, toastMsg, modal, setModal, drill, setDrill, reset }}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);