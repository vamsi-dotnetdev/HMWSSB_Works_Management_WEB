// The three modules of the HMWSSB Works Module tender (section 2 "Various Modules").
// The user picks one module on the Dashboard; the side menu, the Dashboard cards, the notifications and
// the header subtitle then show only that module. Common screens are open in every module.

export const MODULES = [
  {
    id: 'm1', no: 'I', name: 'Module I',
    title: 'Estimates, Sanctions & Tendering',
    short: 'Estimates & Tendering', // header subtitle (full title shows on hover)
    scope: 'Proposal estimates, approvals, AS / TS, pre-tender, BOQ, Schedule A, tendering and post-tender.',
    intro: 'One place for every proposal of HMWSSB – from the estimate on SoR 2025-26 to AS, TS, BOQ, LOA, Schedule A and the signed agreement.',
    views: ['proposals', 'estimate', 'pending', 'workflow', 'tenders', 'bids', 'agreements', 'agencies', 'gismap'],
  },
  {
    id: 'm2', no: 'II', name: 'Module II',
    title: 'Measurement, Billing, QC & SPT Safety',
    short: 'Measurement & Billing',
    scope: 'Measurements in the e-MBook, billing, quality control and SPT safety protocol.',
    intro: 'Every agreement under execution – e-MBook measurements with DGM / GM / CGM checks, bills and payments, quality tests, stores materials and the SPT safety protocol.',
    views: ['embook', 'safety', 'qc', 'materials', 'bills', 'gismap'],
  },
  {
    id: 'm3', no: 'III', name: 'Module III',
    title: 'Contract Management, Dashboards & Reports',
    short: 'Contracts & Reports',
    scope: 'Working estimates, deviations, EOAT, price adjustment, work-done estimate, completion, dashboards and reports.',
    intro: 'Contract management of works in progress – working estimates, deviation statements, extensions of time (EOAT), price adjustment, the work-done estimate and completion, with dashboards and reports.',
    views: ['working', 'deviation', 'eoat', 'price', 'workslip', 'reports'],
  },
];

// Progress, safety, billing and deviation figures of works under execution are on the Dashboard itself
// (Module II and Module III), not on a separate page.
// Screens open in every module: Dashboard (its cards change with the module), Rate Masters,
// Technical Library and Administration
export const COMMON_VIEWS = ['dashboard', 'rates', 'analysis', 'requests', 'library', 'admin'];

// the selected module (Module I when nothing is saved yet)
export const moduleById = (id) => MODULES.find((m) => m.id === id) || MODULES[0];

// can this screen be opened while module "id" is selected?
export const canOpen = (id, view) => COMMON_VIEWS.includes(view) || moduleById(id).views.includes(view);

// the module a screen belongs to (the first one that lists it)
export const ownerOf = (view) => MODULES.find((m) => m.views.includes(view)) || null;

// module to use when the user deliberately opens "view" from a button or row:
// stay in the current module if the screen is part of it, otherwise move to the module that owns it
export const moduleFor = (id, view) => (canOpen(id, view) ? moduleById(id).id : (ownerOf(view) || moduleById(id)).id);

// the screen an execution approval item opens (same rule as the Execution Dashboard)
export const execView = (label) => (/bill/i.test(label) ? 'bills' : /EOAT/.test(label) ? 'eoat' : /Deviation/.test(label) ? 'deviation'
  : /Working/.test(label) ? 'working' : /slip/i.test(label) ? 'workslip' : /Price/.test(label) ? 'price' : 'embook');
