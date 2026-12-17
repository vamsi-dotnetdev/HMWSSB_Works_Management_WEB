// Formula builder for derived quantities (e.g. "carting = excavation − refilling", "jointing = pipe
// length ÷ 5.5, rounded up"). A formula line keeps its terms; its quantity is recalculated after every
// change in the estimate, in dependency order, and the result is stored in the line (l.q) so the
// abstract, seigniorage, e-MBook and working estimate use it like any measured quantity.
//
//   l.f = { terms: [{ op: '+' | '-', src: '<item|variant|angle>' | '#', m: 1, d: 1 }], round: '2' | '0' | 'up' | 'down' }
//   src '#' = a fixed number (m ÷ d).

import { ITEMS, qty, lineKey, sizeTxt } from './estimate.js';
import { r2, inr } from './format.js';

export const ROUND = [['2', 'Keep 2 decimals'], ['0', 'Round to whole number'], ['up', 'Round up'], ['down', 'Round down']];
export function roundBy(v, m) {
  if (m === '0') return Math.round(v);
  if (m === 'up') return Math.ceil(v - 1e-9);
  if (m === 'down') return Math.floor(v + 1e-9);
  return r2(v);
}
export const newFormula = () => ({ terms: [{ op: '+', src: '', m: 1, d: 1 }], round: '2' });

export function keyLabel(key) {
  const [item, size, ang] = String(key).split('|');
  const it = ITEMS[item];
  if (!it) return '(item not in catalogue)';
  const t = sizeTxt(it, { size, ang: ang || undefined });
  return (it.n.length > 60 ? it.n.slice(0, 60) + '…' : it.n) + (t ? ' – ' + t : '');
}

// Checks one formula against the quantities available; returns an error text or ''
function termError(t, own, keys) {
  if (!t.src) return 'Choose an item or "Fixed number" for every term';
  if (!['+', '-'].includes(t.op || '+')) return 'Each term must add (+) or subtract (−)';
  const m = Number(t.m); const d = Number(t.d === '' || t.d == null ? 1 : t.d);
  if (!Number.isFinite(m)) return 'Multiplier must be a number';
  if (!Number.isFinite(d)) return 'Divisor must be a number';
  if (d === 0) return 'Division by zero – the divisor cannot be 0';
  if (t.src !== '#' && t.src === own) return 'A formula cannot use its own item';
  if (t.src !== '#' && !keys.has(t.src)) return 'The item used in this formula is no longer in the estimate';
  return '';
}

// Evaluates a formula with the given totals (used for the live result in the add-item panel too)
export function evalFormula(f, totals, own) {
  if (!f || !f.terms || !f.terms.length) return { q: 0, err: 'Add at least one term' };
  const keys = new Set(Object.keys(totals));
  let v = 0;
  for (const t of f.terms) {
    const e = termError(t, own, keys);
    if (e) return { q: 0, err: e };
    const base = t.src === '#' ? 1 : totals[t.src] || 0;
    const part = (base * Number(t.m)) / Number(t.d === '' || t.d == null ? 1 : t.d);
    v += (t.op === '-' ? -1 : 1) * part;
  }
  const q = roundBy(v, f.round || '2');
  if (q < 0) return { q: 0, err: 'Result is negative (' + inr(q) + ') – check the terms' };
  return { q, err: '' };
}

// Recalculates every formula line of an estimate in dependency order; detects circular references.
export function recalc(p) {
  if (!p || !p.lines) return p;
  const fl = p.lines.filter((l) => l.f);
  if (!fl.length) return p;
  const keyOf = (l) => lineKey(l);
  const byKey = {};
  p.lines.forEach((l) => { (byKey[keyOf(l)] = byKey[keyOf(l)] || []).push(l); });
  // dependency graph: key -> keys used by formula lines of that key
  const deps = {};
  fl.forEach((l) => { const k = keyOf(l); deps[k] = deps[k] || new Set(); l.f.terms.forEach((t) => { if (t.src && t.src !== '#') deps[k].add(t.src); }); });
  const state = {}; const order = []; const cyclic = new Set();
  const visit = (k, path) => {
    if (state[k] === 2) return;
    if (state[k] === 1) { path.slice(path.indexOf(k)).forEach((x) => cyclic.add(x)); return; }
    state[k] = 1;
    (deps[k] || []).forEach((d) => visit(d, [...path, d]));
    state[k] = 2; order.push(k);
  };
  Object.keys(deps).forEach((k) => visit(k, [k]));
  const totals = {};
  const total = (k) => r2((byKey[k] || []).reduce((s, l) => s + (l.f ? (l.q || 0) : qty(l)), 0));
  Object.keys(byKey).forEach((k) => { totals[k] = total(k); });
  order.forEach((k) => {
    (byKey[k] || []).filter((l) => l.f).forEach((l) => {
      if (cyclic.has(k)) { l.q = 0; l.ferr = 'Circular reference – this formula depends on itself through another item'; return; }
      const res = evalFormula(l.f, totals, k);
      l.q = res.q; l.ferr = res.err || undefined;
    });
    totals[k] = total(k);
  });
  return p;
}

export function formulaText(l) {
  if (!l.f) return '';
  const parts = l.f.terms.map((t, i) => {
    const op = i === 0 ? (t.op === '-' ? '− ' : '') : t.op === '-' ? ' − ' : ' + ';
    const m = Number(t.m); const d = Number(t.d || 1);
    const base = t.src === '#' ? String(m) : keyLabel(t.src) + (m !== 1 ? ' × ' + m : '');
    return op + base + (d !== 1 ? ' ÷ ' + d : '');
  }).join('');
  const r = { 0: ' (rounded to whole number)', up: ' (rounded up)', down: ' (rounded down)' }[l.f.round] || '';
  return parts + r;
}

// quantities of every item in the estimate (key -> total), for choosing formula sources
export function keyTotals(lines) {
  const t = {};
  (lines || []).forEach((l) => { const k = lineKey(l); t[k] = r2((t[k] || 0) + (l.f ? l.q || 0 : qty(l))); });
  return t;
}
