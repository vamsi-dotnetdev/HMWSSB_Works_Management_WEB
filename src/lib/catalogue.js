// SoR catalogue and master data (tender 2.1.1.1 / 2.1.1.4).
// Loads the client's master workbook "Data 2025-26 July2025" (3,311 SoR entries of Public Health,
// Building, Plumbing, Electrical and Roads & Bridges, plus material rates, labour rates, machinery
// hire, RCC pipes and DI specials) into the same item catalogue the estimate already uses, so every
// screen (detailed estimate, abstract, e-MBook, working estimate) works with these items unchanged.
// In production this payload comes from the Master Data service (GET /api/master/items?edition=…).

import MASTER from '../data/sor-master-2025-26.json';
import TEMPLATES from '../data/estimate-templates-2025-26.json';
import { ITEMS, addItem, itemList } from './estimate.js';

export { MASTER };
export const LOADED_EDITION = '2025-26';

// sheet of the master workbook → item group shown on screen
const GROUP = {
  'public health engineering rates': 'SoR – Public health',
  'Roads & Bridge Items': 'SoR – Roads & bridges',
  'SoR Building materials': 'SoR – Building',
  'Building PB Items': 'SoR – Plumbing & building',
  'Electrical Items Rates': 'SoR – Electrical',
};
export const SOURCE_FILTERS = [
  ['', 'All sources'],
  ['tpl', 'HMWSSB estimate items'],
  ['Estimate templates', 'Estimate templates (KEY DATA MAIN)'],
  ['SoR – Public health', 'Public health'],
  ['SoR – Building', 'Building'],
  ['SoR – Plumbing & building', 'Plumbing & building'],
  ['SoR – Electrical', 'Electrical'],
  ['SoR – Roads & bridges', 'Roads & bridges'],
  ['Material rates', 'Materials'],
  ['Labour rates', 'Labour'],
  ['Machinery hire', 'Machinery hire'],
  ['Pipes & specials', 'RCC pipes & DI specials'],
  ['Approved OD / quotation', 'Approved OD / quotations'],
];

// Which of No. × L × B × D may be entered (tender 2.1.1.7: restrict entry by the item's unit)
const MODE_DIMS = { lbd: 'NLBD', lb: 'NLB', l: 'NL', nos: 'N', qty: 'N' };
export function unitDims(u) {
  const x = String(u || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(1 ?)?cum$|^cu ?m$|^cubic/.test(x)) return 'NLBD';
  if (/^(1 ?)?(sqm|sq ?m(tr|trs|t)?|sqmt|sq ?mtrs?)$|^one sqm/.test(x)) return 'NLB';
  if (/^(rm|rmt|mtr|metre|meter|m|rate metre)$/.test(x)) return 'NL';
  return 'N';
}

// unique variant labels (the abstract groups lines by item + variant)
function variants(list) {
  const seen = {};
  return list.map(([lab, r]) => { seen[lab] = (seen[lab] || 0) + 1; return { s: seen[lab] > 1 ? lab + ' (' + seen[lab] + ')' : lab, r }; });
}
const ONE = (r) => [{ s: '—', r }];

// search text: lower case, dots removed so "C.I. / D.I." matches "ci di"
export const norm = (x) => String(x).toLowerCase().replace(/(?<=[a-z])\./g, '');
function register(it) {
  it.cat = true;
  it.hay = norm(it.code + ' ' + it.n + ' ' + it.src + ' ' + it.g + ' ' + it.s.map((x) => x.s).join(' '));
  it.head = norm(it.code + ' ' + it.n);
  addItem(it);
}

let loaded = false;
export function loadCatalogue() {
  if (loaded) return;
  loaded = true;
  const M = MASTER;
  // estimate templates: one item with several sub-entries to tick (e.g. road cutting – BT / CC / WBM)
  TEMPLATES.items.forEach((x) => {
    register({
      id: 'tpl:' + x.c, code: x.c, g: 'Estimate templates', n: x.n, u: x.u || 'Unit', sl: 'Sub-entry',
      s: x.s ? variants(x.s) : ONE(x.r), src: 'Estimate template (KEY DATA MAIN) · SoR ' + LOADED_EDITION, y: LOADED_EDITION,
      dims: MODE_DIMS[x.m] || unitDims(x.u), tplB: true,
    });
  });
  M.items.forEach((x) => {
    register({
      id: 'sor:' + x.c, code: x.c, g: GROUP[x.sh] || 'SoR – ' + x.sh, n: x.n, u: x.u || 'Unit', sl: 'Variant',
      s: x.s ? variants(x.s) : ONE(x.r), src: (x.sh || '') + ' · SoR ' + (x.y || LOADED_EDITION), y: x.y || LOADED_EDITION,
      dims: MODE_DIMS[x.m] || unitDims(x.u), rv: x.rv, sec: x.sec, sor: true,
    });
  });
  M.materials.forEach((m, i) => register({ id: 'mat:' + (i + 1), code: 'MAT-' + (i + 1), g: 'Material rates', n: m.material + ' (basic rate)', u: m.unit, sl: 'Variant', s: ONE(m.rates['2025-26']), src: 'Material rates · SoR 2025-26', y: '2025-26', dims: 'N' }));
  M.labour.forEach((m, i) => register({ id: 'lab:' + (i + 1), code: 'LAB-' + (i + 1), g: 'Labour rates', n: 'Labour – ' + m.category + ' (' + m.group + ')', u: 'Day', sl: 'Variant', s: ONE(m.rates['2025-26']), src: 'Labour rates · SoR 2025-26 (I & CAD)', y: '2025-26', dims: 'N' }));
  M.hire.forEach((m, i) => register({ id: 'hire:' + (i + 1), code: 'HIRE-' + (i + 1), g: 'Machinery hire', n: 'Machinery hire – ' + m.machine + ' (hire ' + m.hire + ' + fuel ' + m.fuel + ' + crew ' + m.crew + ')', u: m.unit || 'Hour', sl: 'Variant', s: ONE(m.total), src: 'Hire charges · SoR 2025-26', y: '2025-26', dims: 'N' }));
  M.rccPipes.forEach((m) => {
    const s = ['NP2', 'NP3', 'NP4'].filter((k) => m[k] != null).map((k) => ['Class ' + k, m[k]]);
    if (s.length) register({ id: 'rcc:' + m.dia, code: 'RCC-' + m.dia, g: 'Pipes & specials', n: 'RCC plain-ended pipe, ' + m.dia + ' mm dia (ex-factory, per metre)', u: 'Rmt', sl: 'Class', s: variants(s), src: 'RCC pipes SoR 2025-26', y: '2025-26', dims: 'NL' });
  });
  const tees = M.diSpecialsTees.filter((t) => (t.total || t.basic) > 0).map((t) => [t.description + ' (' + t.weightKg + ' kg)', t.total || t.basic]);
  if (tees.length) register({ id: 'di-tees', code: 'DI-SPL-TEES', g: 'Pipes & specials', n: 'DI socketed specials / tees (per piece)', u: 'Each', sl: 'Size', s: variants(tees), src: 'DI specials · SoR 2025-26', y: '2025-26', dims: 'N' });
}
loadCatalogue();

export const catalogueCount = () => MASTER.items.length;
export const searchableCount = () => itemList().length;

// Item of a custom-rate request raised from an estimate (tender 2.1.1.5 / 2.1.1.6): usable in the
// estimate at once, but the estimate cannot be submitted until the rate is approved by the ENC (L6).
export function reqItem(r) {
  return { id: 'req:' + r.id, code: r.id, g: 'Approved OD / quotation', n: r.item, u: r.unit || 'Each', sl: 'Variant', s: ONE(+r.rate || 0), src: r.kind + ' ' + r.id + (r.step >= 6 ? ' · approved by ENC' : ' · awaiting approval'), pending: r.step < 6, req: r.id, dims: unitDims(r.unit), cat: true };
}
export function registerRequests(requests) {
  (requests || []).filter((r) => r.est).forEach((r) => { const it = reqItem(r); it.hay = norm(it.code + ' ' + it.n + ' ' + it.src); it.head = norm(it.code + ' ' + it.n); addItem(it); });
}

// ---------- search (keyword filtering + relevance ranking) ----------
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function tokens(q) { return norm(q || '').split(/[\s,]+/).filter(Boolean); }

export function searchItems(q, { group = '', limit = 12, recent = [] } = {}) {
  const toks = tokens(q);
  const out = [];
  if (!toks.length) return out;
  const phrase = toks.join(' ');
  const words = toks.map((t) => new RegExp('(^|[^a-z0-9])' + esc(t)));
  itemList().forEach((it) => {
    if (group === 'tpl' ? it.cat : group && it.g !== group) return;
    const hay = it.hay || (it.hay = norm(it.id + ' ' + it.n + ' ' + (it.src || '') + ' ' + it.g + ' ' + it.s.map((x) => x.s).join(' ')));
    const head = it.head || (it.head = norm((it.code || it.id) + ' ' + it.n));
    let sc = 0;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.length <= 2 ? !words[i].test(hay) : hay.indexOf(t) < 0) return; // short words must start a word
      if (head.indexOf(t) >= 0) sc += 2; else sc += 0.5; // found only in a variant / source
      if (words[i].test(head)) sc += 2;                  // matches the start of a word
    }
    const code = norm(it.code || it.id);
    if (code === phrase) sc += 60; else if (code.startsWith(phrase)) sc += 15;
    if (toks.length > 1 && head.indexOf(phrase) >= 0) sc += 6;
    if (!it.cat || it.tplB) sc += 4;            // HMWSSB estimate items and estimate templates come first
    if (recent.includes(it.id)) sc += 3;
    if (it.pending) sc -= 2;
    sc += Math.max(0, 2 - it.n.length / 120);   // shorter, specific descriptions first
    const vmatch = it.s.filter((v) => toks.some((t) => t.length > 2 && norm(v.s).indexOf(t) >= 0)).map((v) => v.s);
    out.push({ it, sc, vmatch });
  });
  out.sort((a, b) => b.sc - a.sc || a.it.n.length - b.it.n.length);
  return out.slice(0, limit);
}

// highlight helper: returns [text, isMatch] pieces
export function highlight(text, toks) {
  if (!toks.length) return [[text, false]];
  // marks the words at the start of a word only (so "di" does not light up inside "gradient")
  const re = new RegExp('(?<![a-z0-9])(' + [...toks].sort((a, b) => b.length - a.length).map(esc).join('|') + ')', 'ig');
  const out = []; let last = 0; const s = String(text); let m;
  while ((m = re.exec(s))) { if (m.index > last) out.push([s.slice(last, m.index), false]); out.push([m[0], true]); last = m.index + m[0].length; }
  if (last < s.length) out.push([s.slice(last), false]);
  return out;
}
