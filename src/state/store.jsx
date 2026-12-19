// App-wide state: one React context.
// update(fn) clones the state, records changes and saves it.
// Fixed the missing closing brace in the update function.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { freshState, newDraft } from '../lib/seed.js';
import { addItem } from '../lib/estimate.js';
import { notifications } from '../lib/notify.js';
import { registerRequests } from '../lib/catalogue.js';
import { AGENCIES } from '../lib/masters.js';

import {
  loadState,
  saveState,
} from '../services/storageService.js';

import {
  recordProposalChanges,
} from '../lib/proposalHistory.js';

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [S, setS] = useState(() => {
    const s = loadState() || freshState();

    // English language only.
    s.lang = 'en';

    (s.extra || []).forEach(addItem);

    registerRequests(s.requests);

    // Identify seeded sample proposals.
    (s.proposals || []).forEach((p) => {
      if (
        p.sample === undefined &&
        /^WM\/2026-27\/01(0[1-9]|1[0-6])$/.test(p.id)
      ) {
        p.sample = true;
      }
    });

    // Initialise a blank estimate for older saved data.
    if (s.draftV !== 3) {
      s.draft = newDraft();

      s.draft.stat = (
        s.statMaster || s.draft.stat
      ).map((x) => ({ ...x }));

      s.estStep = 0;
      s.draftV = 3;
    }

    s.recentItems = s.recentItems || [];

    // Initialise selected module.
    if (!['m1', 'm2', 'm3'].includes(s.module)) {
      s.module = 'm1';
    }

    // Initialise agency master.
    if (!Array.isArray(s.agencies)) {
      s.agencies = AGENCIES.map((a) => ({
        ...a,
        status: 'Active',
      }));
    }

    return s;
  });

  const [toastMsg, setToastMsg] = useState('');
  const [modal, setModal] = useState(null);
  const [drill, setDrill] = useState(null);

  const timer = useRef(null);

  // Save state after every update.
  useEffect(() => {
    saveState(S);
  }, [S]);

  // Update state and record proposal modifications.
  const update = useCallback((fn) => {
    const changedAt = new Date().toISOString();

    setS((prev) => {
      const n = structuredClone(prev);

      fn(n);

      // Automatically record changes made by officers.
      recordProposalChanges(prev, n, changedAt);

      // Clear read status when a notification is resolved.
      const tracked = (id) =>
        id.startsWith('missing-docs:') ||
        id.startsWith('unresolved-deviation:') ||
        id.startsWith('incident:');

      if (n.notifSeen?.some(tracked)) {
        const active = new Set(
          notifications({
            ...n,
            role: 'Manager',
          }).map((x) => x.id)
        );

        n.notifSeen = n.notifSeen.filter(
          (id) => !tracked(id) || active.has(id)
        );
      }

      return n;
    });
  }, []);

  // Switch modules without modifying proposal data.
  const selectModule = useCallback((module) => {
    setS((previous) =>
      previous.module === module
        ? previous
        : {
            ...previous,
            module,
          }
    );
  }, []);

  // Display notification messages.
  const toast = useCallback((m) => {
    setToastMsg(m);

    clearTimeout(timer.current);

    timer.current = setTimeout(
      () => setToastMsg(''),
      2600
    );
  }, []);

  // Reset application state.
  const reset = useCallback(() => {
    setS(freshState());
  }, []);

  return (
    <Ctx.Provider
      value={{
        S,
        update,
        selectModule,
        toast,
        toastMsg,
        modal,
        setModal,
        drill,
        setDrill,
        reset,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);