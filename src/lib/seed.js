// Sample data for the prototype (replaced by backend data later)

import { STAT0, DOCS } from './constants.js';
import { D, buildPipeline, totalOf, snapOf } from './estimate.js';
import { uid, daysAgo } from './format.js';
import { stepRole, tplFor } from './workflow.js';
import { attachExecution } from './seedExec.js';
import { sampleRoute, centerOf } from './geo.js';

// A new estimate starts blank: every Work details field (including the SoR year, price date and
// monthly rates) is typed or chosen by the user; no items, GIS route or documents.
// Statutory charges, lump-sum heads and the lead-chart sources are master data, so they are kept.
export function newDraft() {
  return {
    id: 'DRAFT',
    name: '',
    head: '', type: '', nature: '',
    region: '', zone: '', circle: '', division: '', sub: '', section: '',
    mcc: '',
    just: '',
    sor: '', month: '', pd: '',
    lines: [],
    stat: STAT0.map((s) => ({ ...s })),
    ls: [{ n: 'Road cutting charges (GHMC)', a: 0 }, { n: 'TGSPDCL pole / line shifting', a: 0 }, { n: 'Tree cutting', a: 0 }, { n: 'Tender publication in newspapers & unforeseen items', a: 0 }],
    round: 100000,
    lead: D.lead.map((x) => ({ ...x })), leadSigned: false,
    gis: { pts: [], assets: [] }, docs: {},
    reached: 0, // the furthest estimate step unlocked so far (steps open one by one)
    step: 0, hist: [],
  };
}

// Sample proposals for the demo approval workflow keep their filled-in work details and items
function sampleDraft() {
  const opts = { mat: 'di_k7', dia: '150', len: 1200, bt: 10, cc: 10, wbm: 0, rock: 8, depth: '' };
  return Object.assign(newDraft(), {
    name: 'Replacement of old CI distribution lines with DI K7 pipes, Sub-Zone 4B, Uppal',
    head: 'Projects', type: 'Replacement', nature: 'Water supply – distribution',
    region: 'Region 2 (East)', zone: 'Zone – Uppal',
    sor: '2025-26', month: 'July 2025', pd: '2025-08-30',
    circle: 'O&M Circle 3', division: 'Division 6', sub: 'Sub-division 2', section: 'Section Uppal',
    mcc: 'MCC/2026/48213 (low pressure & frequent leaks)',
    just: 'Old CI lines laid in 1980s; repeated leaks recorded at 14 locations in the last 12 months.',
    // every line keeps the rate it was priced at (rate snapshot with SoR edition and price date)
    lines: [...buildPipeline({ ...opts, dia: '100', len: 1850 }), ...buildPipeline(opts), ...buildPipeline({ ...opts, dia: '200', len: 325 })].map((l) => ({ ...l, snap: snapOf(l, { sor: '2025-26', pd: '2025-08-30' }, '2025-08-30 10:00') })),
    ls: [{ n: 'Road cutting charges (GHMC)', a: 0 }, { n: 'TGSPDCL pole / line shifting', a: 0 }, { n: 'Tree cutting', a: 0 }, { n: 'Tender publication in newspapers & unforeseen items', a: 50000 }],
    docs: { 0: true, 2: true }, reached: 7,
  });
}

const BIDS = [{ n: 'Bidder 1 – M/s Alpha Infra Works', q: -4.2 }, { n: 'Bidder 2 – M/s Beta Pipeline Contractors', q: -1.75 }, { n: 'Bidder 3 – M/s Gamma Civil Engineers', q: 2.4 }];

function sample(n, name, head, step, lines, extra) {
  const p = Object.assign(sampleDraft(), {
    id: 'WM/2026-27/' + String(n).padStart(4, '0'), name, head, lines, step,
    sample: true, // demo data: kept for the execution / contract pages, hidden from the Module I pages
    leadSigned: step > 1, gis: { pts: [[120, 300], [520, 300]], assets: [] },
    docs: Object.fromEntries(DOCS.map((d, i) => [i, !!d[1]])),
  }, extra || {});
  p.gis = { pts: sampleRoute(n, centerOf(p), 700), assets: [] }; // sample route on the real map
  const ago = 4 + (15 - step) * 3 + n;
  p.created = daysAgo(ago).slice(0, 10);
  p.hist = [];
  for (let s = 0; s < Math.min(step, 15); s++) {
    p.hist.push({ s, by: stepRole(p, s), act: s === 0 ? 'Submitted' : 'Approved', at: daysAgo(ago - s * 2 > 0 ? ago - s * 2 : 1), rem: s === 0 ? 'Proposal with estimate and documents submitted.' : 'Verified and recommended.', dsc: true });
  }
  if (step > 8) p.fcn = 'FCN/2026-27/' + (310 + n);
  if (step > 9) p.asNo = 'AS/Dir(E)/2026-27/' + (120 + n);
  if (step > 10) p.tsNo = 'TS/' + (n % 2 ? 'GM' : 'CGM') + '/2026-27/' + (80 + n);
  if (step > 11) p.tender = { tpl: tplFor(totalOf(p)), notice: 'e-Tender No. ' + (40 + n) + '/HMWSSB/2026-27', bids: BIDS.map((b) => ({ ...b })) };
  if (step > 12) p.loa = (totalOf(p) > 1e6 ? 'LOA' : 'WO') + '/2026-27/' + (60 + n);
  if (step > 14) p.agr = { no: 'Agt. No. ' + (20 + n) + '/2026-27', dt: daysAgo(3).slice(0, 10), months: 6 };
  if (p.returned) p.hist = [
    { s: 0, by: 'Manager', act: 'Submitted', at: daysAgo(6), rem: 'Proposal submitted.', dsc: true },
    { s: 1, by: 'DGM', act: 'Returned for correction', at: daysAgo(4), rem: 'Lead for sand to be revised to the nearest approved source; attach NOC from GHMC.', dsc: true },
  ];
  return p;
}

const civil = (arr) => arr.map(([item, size, f]) => ({ uid: uid(), grp: 'Items', item, size: String(size), N: 1, L: 0, B: 0, D: 0, ...f }));
const B = (o) => buildPipeline({ bt: 20, cc: 10, wbm: 0, rock: 5, depth: '', ...o });

export function seedProposals() {
  return [
    sample(101, 'Replacement of 600 mm DI K9 transmission main from Sahebnagar reservoir (450 m)', 'Transmission', 6, B({ mat: 'di_k9', dia: '600', len: 450 })),
    sample(102, 'Laying 110 mm HDPE distribution line, Ramanthapur colony', 'Budget', 5, B({ mat: 'hdpe_sup', dia: '110', len: 1600 })),
    sample(103, 'Interconnection of 400 mm DI main with sluice valves at Habsiguda', 'Projects', 12, B({ mat: 'di_k7', dia: '400', len: 260 })),
    sample(104, 'Repair of leaking 300 mm DI feeder main near Nacharam', 'AMS', 11, civil([['cc_cut', '—', { L: 12, B: 1.2, D: 0.15 }], ['ew_mech', '—', { L: 12, B: 1.2, D: 1.5 }], ['cut_di', '300', { N: 2 }], ['di_collar', '300', { N: 2 }], ['jnt_rg', '300', { N: 4 }], ['gasket', '300', { N: 4 }], ['barric', '—', { L: 30 }], ['refill', '—', { q: 18 }]])),
    sample(105, 'Re-doing 15 mm house service connections, Tarnaka', 'LOC', 15, civil([['hsc_tap', '15', { N: 120 }], ['hsc_mdpe', '15 (½")', { N: 120 }], ['lay_small', '20', { L: 1800 }], ['bt_cut', '—', { L: 300, B: 0.45, D: 0.15 }]])),
    sample(106, 'Raising of water-supply manholes and valve chambers, Uppal ring road', 'Other O&M works', 9, civil([['mh_raise', '—', { N: 36 }], ['mh_cover', 'HD-20 · 500', { N: 36 }], ['vc_200', '—', { N: 8 }], ['barric', '—', { L: 400 }]])),
    sample(107, '63 mm HDPE connection line for apartment complex (DCW)', 'SWC works (DCW)', 0, B({ mat: 'hdpe_sup', dia: '63', len: 380 }), { returned: true }),
    sample(108, 'Replacement of 200 mm AC main with DI K7, Mallapur', 'Budget', 13, B({ mat: 'di_k7', dia: '200', len: 900 })),
    sample(109, 'Laying 250 mm DI K7 feeder main to new GLSR, Chintal', 'Projects', 2, B({ mat: 'di_k7', dia: '250', len: 2100 })),
    sample(110, 'Dummy arrangement and cutting works for 150 mm lines, Moula Ali', 'AMS', 1, civil([['dummy', '150', { N: 6 }], ['cut_di', '150', { N: 12 }], ['ew_mech', '—', { L: 18, B: 0.75, D: 1 }], ['refill', '—', { q: 12 }]])),
    sample(111, 'Replacement of 450 mm DI K7 feeder main, Kapra', 'Transmission', 7, B({ mat: 'di_k7', dia: '450', len: 7600 })),
    sample(112, 'Shifting of 100 mm DI line for SPT safety rectification, Boduppal', 'SPT', 3, B({ mat: 'di_k7', dia: '100', len: 520 })),
    sample(113, 'Replacement of old CI lines with 150 mm & 100 mm DI K7, Sub-Zone 2A, Uppal', 'Projects', 15, [...B({ mat: 'di_k7', dia: '150', len: 900 }), ...B({ mat: 'di_k7', dia: '100', len: 1150 })]),
    sample(114, 'Laying 300 mm DI K7 feeder main, Nacharam to Mallapur (18-month contract)', 'Transmission', 15, B({ mat: 'di_k7', dia: '300', len: 2600 })),
    sample(116, 'Raising of manholes and valve chambers, Moula Ali', 'Other O&M works', 15, civil([['mh_raise', '—', { N: 48 }], ['mh_cover', 'HD-20 · 500', { N: 48 }], ['barric', '—', { L: 600 }]])),
  ];
}

export function seedRequests() {
  return [
    { id: 'OD/2026-27/014', kind: 'Observed Data', item: 'Lifting & re-laying precast chamber covers in narrow lanes', unit: 'Each', rate: 1840, by: 'Manager', at: daysAgo(9), step: 3 },
    { id: 'QT/2026-27/006', kind: 'Quotation rate', item: 'Electro-fusion coupler 110 mm OD (PE-100)', unit: 'Each', rate: 612, by: 'GM', at: daysAgo(4), step: 1,
      quotes: [{ v: 'M/s Deccan Polymers', g: '36AAACD1234F1Z5', a: 612 }, { v: 'M/s Hyd Pipe Fittings', g: '36AABFH5678K1Z2', a: 655 }, { v: 'M/s Charminar Traders', g: '36AACFC9012L1Z9', a: 690 }] },
    { id: 'ND/2026-27/003', kind: 'New data item', item: 'Pipe leak repair with stainless-steel repair clamp, 150 mm DI', unit: 'Each', rate: 4920, by: 'Manager', at: daysAgo(20), step: 5 },
  ];
}

export function freshState() {
  return { role: 'Manager', lang: 'en', module: 'm1', demo: true, draft: newDraft(), proposals: attachExecution(seedProposals()), execSel: 'WM/2026-27/0113', requests: seedRequests(), sel: null, estStep: 0, draftV: 3, filt: { head: '', grp: '', q: '' }, extra: [], open: {}, hot: false, statMaster: STAT0.map((s) => ({ ...s })), delegations: [], events: [], notifSeen: [] };
}