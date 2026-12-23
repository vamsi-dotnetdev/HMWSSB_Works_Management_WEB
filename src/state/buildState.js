// Builds the state object the pages work with, from the API's load answer (see state/store.jsx).
// Kept in a plain .js file (no React) so it can also be used by tests and scripts.

import { freshState, newDraft, seedRequests } from '../lib/seed.js';
import { addItem, totalOf } from '../lib/estimate.js';
import { STAT0 } from '../lib/constants.js';
import { registerRequests } from '../lib/catalogue.js';
import { AGENCIES } from '../lib/masters.js'; // loads the SoR catalogue (3,311 entries) into the item master
import { isPrefKey } from '../services/storageService.js';

// Starting values for a user who has nothing saved yet (no sample works – those come from the database)
export function localDefaults() {
  return {
    role: 'Manager', lang: 'en', module: 'm1', demo: true, draft: newDraft(), proposals: [], execSel: null, requests: [],
    sel: null, estStep: 0, draftV: 3, filt: { head: '', grp: '', q: '' }, extra: [], open: {}, hot: false,
    statMaster: STAT0.map((s) => ({ ...s })), delegations: [], events: [], notifSeen: [],
  };
}

// The state the pages work with, built from the API's load answer and the signed-in user
export function buildState(data, user) {
  const s = localDefaults();
  Object.entries(data.settings || {}).forEach(([k, v]) => { if (v !== null && v !== undefined) s[k] = v; });
  Object.entries(data.prefs || {}).forEach(([k, v]) => { if (isPrefKey(k) && v !== null && v !== undefined) s[k] = v; });
  s.proposals = (data.proposals || []).map((x) => x.data);
  // rate requests and agencies are not in the database for now: sample lists from the app
  s.requests = seedRequests();
  s.agencies = [];

  // role and user come from the login token – fixed for the session
  s.role = user.roleKey;
  s.session = { user: user.username, role: user.roleKey, name: user.roleName, place: user.place, at: new Date().toISOString() };

  s.lang = 'en';
  (s.extra || []).forEach(addItem);
  registerRequests(s.requests); // custom rates raised from estimates (OD / quotation)
  // sample proposals: the seeded IDs are WM/2026-27/0101 to 0116
  (s.proposals || []).forEach((p) => { if (p.sample === undefined && /^WM\/2026-27\/01(0[1-9]|1[0-6])$/.test(p.id)) p.sample = true; });
  // one-time switch to a blank new estimate (older saves held a sample work in the draft); saved proposals are untouched
  if (s.draftV !== 3) { s.draft = newDraft(); s.draft.stat = (s.statMaster || s.draft.stat).map((x) => ({ ...x })); s.estStep = 0; s.draftV = 3; }
  s.recentItems = s.recentItems || [];
  // selected module (Module I, II or III – see lib/modules.js)
  if (!['m1', 'm2', 'm3'].includes(s.module)) s.module = 'm1';
  // agency (contractor) master – starting list when the database has none yet
  if (!Array.isArray(s.agencies) || !s.agencies.length) s.agencies = AGENCIES.map((a) => ({ ...a, status: 'Active' }));
  // work selected on the execution pages: the sample work in execution, else the first work in execution
  if (!s.execSel || !s.proposals.some((p) => p.id === s.execSel)) {
    const w = s.proposals.find((p) => p.id === 'WM/2026-27/0113' && p.exec) || s.proposals.find((p) => p.exec);
    s.execSel = w ? w.id : null;
  }
  return s;
}

// The sample data of the app, as sent to the API by "Reset demo data" (Admin only)
export function sampleData() {
  const f = freshState();
  return {
    proposals: f.proposals.map((p) => ({ ...p, _total: Math.round(totalOf(p) * 100) / 100 })),
    settings: { statMaster: f.statMaster, delegations: f.delegations, events: f.events, extra: f.extra },
  };
}

