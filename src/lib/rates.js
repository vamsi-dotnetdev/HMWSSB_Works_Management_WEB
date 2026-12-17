// Rate tracking for estimates (tender 2.1.1.1 "Tracking of rates", 2.1.1.4 versioning):
// SoR edition and price date of the estimate, the rate snapshot of every line, and warnings when
// a line's rate no longer matches the master, the edition is not loaded, or a custom rate is pending.

import { ITEMS, masterRate, lineKey, sizeTxt, snapOf } from './estimate.js';
import { MASTER, LOADED_EDITION } from './catalogue.js';
import { inr } from './format.js';

export const EDITIONS = MASTER.editions; // [{id, effectiveFrom, proceedings, wageZones, go?}]
export const editionOf = (id) => EDITIONS.find((e) => e.id === id);
export const WAGE_ZONES = MASTER.wageZones;

const fmtDate = (d) => (d ? d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + d.slice(0, 4) : '');

// Which SoR edition is in force on a price date
export function editionOn(pd) {
  if (!pd) return null;
  return [...EDITIONS].filter((e) => e.effectiveFrom <= pd).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0] || null;
}

// warnings for the estimate as a whole
export function basisWarnings(p) {
  const out = [];
  const ed = p.sor || LOADED_EDITION;
  if (ed !== LOADED_EDITION) out.push({ lvl: 'warn', t: `Item rates of SoR ${ed} are not loaded in this prototype – SoR ${LOADED_EDITION} rates are applied.` });
  if (!p.pd) out.push({ lvl: 'warn', t: 'Price date is not entered – enter the date on which the rates are taken.' });
  else {
    const e = editionOf(ed);
    const inForce = editionOn(p.pd);
    if (e && p.pd < e.effectiveFrom) out.push({ lvl: 'warn', t: `Price date ${fmtDate(p.pd)} is before SoR ${ed} came into force (${fmtDate(e.effectiveFrom)}).` });
    else if (inForce && inForce.id !== ed) out.push({ lvl: 'warn', t: `On the price date ${fmtDate(p.pd)} SoR ${inForce.id} is in force (from ${fmtDate(inForce.effectiveFrom)}). The estimate is prepared on SoR ${ed} – record the reason or change the SoR year.` });
  }
  if (ed === '2026-27' && !p.wz) out.push({ lvl: 'warn', t: 'SoR 2026-27 has zone-wise wages – choose the wage zone (I Corporations / II Municipalities / III Rural).' });
  return out;
}

// warnings per item (key) of the estimate
export function lineWarnings(p) {
  const out = [];
  const seen = new Set();
  (p.lines || []).forEach((l) => {
    const k = lineKey(l);
    if (seen.has(k)) return;
    seen.add(k);
    const it = ITEMS[l.item];
    if (!it) { out.push({ k, lvl: 'block', t: 'Item ' + l.item + ' is not in the master data.' }); return; }
    const name = (it.n.length > 70 ? it.n.slice(0, 70) + '…' : it.n) + (sizeTxt(it, l) ? ' – ' + sizeTxt(it, l) : '');
    if (it.pending) out.push({ k, lvl: 'block', name, t: `Custom rate ₹${inr(masterRate(l))} (${it.src}) is awaiting approval up to the ENC (Level 6). The estimate cannot be submitted until it is approved.` });
    const all = p.lines.filter((x) => lineKey(x) === k);
    const snaps = all.filter((x) => x.snap);
    const mr = masterRate(l);
    const diff = snaps.find((x) => Math.abs(x.snap.r - mr) > 0.004);
    if (diff && !it.pending) out.push({ k, lvl: 'warn', fix: 'refresh', name, t: `Rate in this estimate ₹${inr(diff.snap.r)} (taken ${diff.snap.at} on SoR ${diff.snap.ed}) differs from the master rate today ₹${inr(mr)}.` });
    const oldEd = snaps.find((x) => x.snap.ed && x.snap.ed !== (p.sor || LOADED_EDITION));
    if (oldEd) out.push({ k, lvl: 'warn', fix: 'refresh', name, t: `Line priced on SoR ${oldEd.snap.ed}; the estimate is on SoR ${p.sor}.` });
    if (it.rv) out.push({ k, lvl: 'info', name, t: 'Master data note: ' + it.rv + '.' });
    if (it.cat && it.y && it.y !== (p.sor || LOADED_EDITION) && !it.req) out.push({ k, lvl: 'info', name, t: `Rate is from SoR ${it.y}.` });
  });
  return out;
}

export const allWarnings = (p) => [...basisWarnings(p), ...lineWarnings(p)];
export const blocking = (p) => lineWarnings(p).filter((w) => w.lvl === 'block');

// refresh the snapshot of one item (key) or of every line to today's master rate
export function refreshRates(d, key) {
  d.lines.forEach((l) => { if (!key || lineKey(l) === key) l.snap = snapOf(l, d); });
}
export { fmtDate };
