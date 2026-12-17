// Execution, billing and contract-management rules (e-MBook, checks, safety, QC, materials,
// bills, working estimate, deviation, EOAT, price adjustment, work slip).
// Pure functions on the proposal object – the same rules can later move to the backend.

import { ITEMS, genAbs, qty, sizeTxt, seigniorage } from './estimate.js';
import { lowestBid } from './workflow.js';
import { r2 } from './format.js';
import { lmmOf, splitAmt } from './lmm.js';

export const keyOf = (l) => l.item + '|' + l.size + '|' + (l.ang || '');

// ---------- approval chains (role codes per step; '/' = any of these roles) ----------
export const CHAINS = {
  emb: [['Manager', 'Request e-MBook'], ['DGM', 'Verify against AS / TS and Schedule A'], ['GM', 'Authorise issue of e-MBook']],
  bill: [['Manager', 'Prepare bill from e-MBook'], ['Agency', 'Agency accepts measurements'], ['DGM', 'Completeness, materials & safety sign-off'], ['GM', 'Validate items & quality (random)'], ['Finance', 'Deductions, BG validity & pass order'], ['Finance', 'Payment released (digital pass order)']],
  wk: [['Manager', 'Prepare working estimate'], ['DGM', 'Validate quantities'], ['GM/CGM/Director/ENC', 'Approve working estimate'], ['Finance', 'Budget alignment & financial impact']],
  dev: [['Manager', 'Draft deviation statement'], ['DGM', 'Review & validate'], ['GM/CGM', 'Approve for working estimate']],
  eoat1: [['Manager', 'Initiate EOAT with progress data'], ['DGM', 'Review delay justification'], ['GM/CGM', 'Approve 1st extension']],
  eoatN: [['Manager', 'Initiate EOAT with progress data'], ['DGM', 'Review delay justification'], ['CGM/Director/ENC', 'Approve further extension'], ['MD', 'MD / Government (high-value works)']],
  pa: [['Manager', 'Prepare price adjustment'], ['DGM/GM/CGM', 'Verify'], ['Director/ENC', 'Approve']],
  slip: [['Manager', 'Draft work slip'], ['DGM', 'Review & validate'], ['GM/CGM', 'Approve – work closed']],
};
export const chainRoles = (chain, step) => (chain[step] ? chain[step][0].split('/') : []);
export const canAct = (S, chain, step) => step < chain.length && (S.demo || chainRoles(chain, step).includes(S.role));

// ---------- Schedule A (agreement items at accepted tender %) ----------
export function scheduleA(p) {
  const pct = (p.exec && p.exec.pct != null) ? p.exec.pct : lowestBid(p).q;
  const f = 1 + pct / 100;
  return genAbs(p).rows.map((r) => ({ key: keyOf(r), item: r.item, size: r.size, ang: r.ang, it: r.it, q: r.q, rate: r2(r.rate * f), amt: r2(r.q * r.rate * f) }));
}
export const contractValue = (p) => r2(scheduleA(p).reduce((s, r) => s + r.amt, 0));

// ---------- measurements ----------
export const measQty = (m) => qty(m);
export const lineLabel = (m) => { const it = ITEMS[m.item]; const s = sizeTxt(it, m); return it.n + (s ? ' – ' + s : ''); };
export function executed(p, onlyChecked = false) {
  const out = {};
  (p.exec ? p.exec.meas : []).forEach((m) => { if (onlyChecked && !m.chk.dgm) return; out[m.key] = r2((out[m.key] || 0) + measQty(m)); });
  return out;
}
export function rateFor(p, key) {
  const row = scheduleA(p).find((r) => r.key === key);
  if (row) return row.rate;
  const [item, size, ang] = key.split('|'); const it = ITEMS[item];
  const s = it && it.s.find((x) => x.s === size && (!x.a || x.a === ang));
  const pct = p.exec ? p.exec.pct : 0;
  return s ? r2(s.r * (1 + pct / 100)) : 0; // supplemental item at Master Data / OD / quotation rate
}
// GM test-check and CGM super-check selections (random but repeatable)
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
export const gmPick = (m) => hash(m.id) % 4 === 0;      // about 25% of entries
export const cgmPick = (m) => hash(m.id + 'c') % 8 === 0; // about 12% of entries
export function pendingChecks(p) {
  const ms = p.exec ? p.exec.meas : [];
  return {
    dgm: ms.filter((m) => !m.chk.dgm).length,
    gm: ms.filter((m) => m.chk.dgm && gmPick(m) && !m.chk.gm).length,
    cgm: ms.filter((m) => m.chk.dgm && cgmPick(m) && !m.chk.cgm).length,
    agency: ms.filter((m) => !m.accepted).length,
  };
}

// ---------- safety & QC gates ----------
export const openHazards = (p) => (p.exec ? p.exec.safety.forms.filter((f) => f.hazard && !f.resolved) : []);
export const hasForm = (p, type) => !!(p.exec && p.exec.safety.forms.some((f) => f.type === type));
export function qcState(p) {
  const t = p.exec ? p.exec.qc : [];
  const inh = t.filter((x) => x.kind === 'In-house'), tp = t.filter((x) => x.kind === 'Third-party');
  return { inh, tp, failed: t.filter((x) => x.result === 'Fail' && !x.retestOk), inhDone: inh.length > 0 && inh.every((x) => x.result !== 'Pending'), tpDone: tp.length > 0 && tp.every((x) => x.result !== 'Pending') };
}
export function slaState(p) {
  const e = p.exec; if (!e || !e.start) return { days: 0, over: 0 };
  const end = e.completedOn ? new Date(e.completedOn) : new Date();
  const days = Math.max(0, Math.round((end - new Date(e.start)) / 864e5));
  return { days, over: Math.max(0, days - e.slaDays) };
}

// ---------- materials (IMS) ----------
export function materials(p) {
  const ex = executed(p);
  return (p.exec ? p.exec.gp : []).map((g) => {
    const used = r2(ex[g.key] || 0);
    const bal = r2(g.issued - used - (g.ret || 0));
    return { ...g, used, bal, over: used > g.issued, returnDue: bal > 0 };
  });
}

// ---------- bills ----------
export const DEDUCTIONS = [
  { k: 'it', n: 'Income-tax TDS', p: 2 },
  { k: 'gsttds', n: 'GST TDS (CGST 1% + SGST 1%)', p: 2 },
  { k: 'cess', n: 'Labour cess', p: 1 },
];
export function billCalc(p, measIds, final) {
  const ms = p.exec.meas.filter((m) => measIds.includes(m.id));
  const byKey = {};
  ms.forEach((m) => { byKey[m.key] = r2((byKey[m.key] || 0) + measQty(m)); });
  const rows = Object.entries(byKey).map(([key, q]) => { const rate = rateFor(p, key); const [item, size, ang] = key.split('|'); return { key, label: lineLabel({ item, size, ang: ang || undefined }), u: ITEMS[item].u, q, rate, amt: r2(q * rate) }; });
  const value = r2(rows.reduce((s, r) => s + r.amt, 0));
  const gst = r2(value * 0.18);
  const cv = contractValue(p) || 1;
  const seig = r2((seigniorage(p.lines).total * value) / cv);
  const ded = DEDUCTIONS.map((d) => ({ ...d, a: r2((value * d.p) / 100) }));
  ded.push({ k: 'seig', n: 'Seigniorage recovery (pro-rata)', a: seig });
  const pen = (p.exec.safety.penalties || []).filter((x) => !x.recovered).reduce((s, x) => s + x.amt, 0);
  if (pen) ded.push({ k: 'pen', n: 'Safety / SLA penalties', a: pen });
  const totalDed = r2(ded.reduce((s, d) => s + d.a, 0));
  return { rows, value, gst, gross: r2(value + gst), ded, totalDed, net: r2(value + gst - totalDed), final };
}
export const unbilledChecked = (p) => (p.exec ? p.exec.meas.filter((m) => m.chk.dgm && !m.bill) : []);
export function billBlocks(p, final) {
  const out = [];
  if (openHazards(p).length) out.push('Unresolved safety hazard – measurements are blocked by the safety gate');
  if (qcState(p).failed.length) out.push('A QC test has failed and is not re-tested');
  if (!unbilledChecked(p).length) out.push('No DGM-checked measurements waiting to be billed');
  if ((p.exec.gisCount || 0) !== p.exec.meas.length) out.push('GIS not updated from e-MBook drawings (e-MBook → Drawings & GIS) – CDC recommends payment only after the update');
  if (final) {
    const pc = pendingChecks(p);
    if (pc.dgm || pc.gm || pc.cgm) out.push('Check measurement / test check / super check still pending');
    if (!qcState(p).inhDone || !qcState(p).tpDone) out.push('In-house and third-party QC must both be completed for the final bill');
    if (!hasForm(p, 'Completion safety review')) out.push('Completion safety review (debris, trench restoration, manhole flushing) not filed');
  }
  return out;
}

// ---------- working estimate / deviation / work slip ----------
export function deviationRows(p) {
  const ex = executed(p, true); const sa = scheduleA(p); const tbd = (p.exec && p.exec.tbd) || {};
  // supplemental items added in the work-to-be-done estimate (tender 2.3.1.1 (b): add / delete items)
  const wadd = (p.exec && p.exec.wadd) || [];
  const keys = [...new Set([...sa.map((r) => r.key), ...Object.keys(ex).filter((k) => !sa.some((r) => r.key === k)), ...wadd])];
  return keys.map((key) => {
    const r = sa.find((x) => x.key === key);
    const [item, size, ang] = key.split('|');
    const agreed = r ? r.q : 0; const done = ex[key] || 0; const toDo = tbd[key] != null ? +tbd[key] : Math.max(0, r2(agreed - done));
    const total = r2(done + toDo); let diff = r2(total - agreed); const rate = rateFor(p, key);
    if (agreed && Math.abs(diff) < agreed * 0.005) diff = 0; // ignore rounding-level differences
    const pct = agreed ? r2((diff / agreed) * 100) : 100;
    return { key, label: lineLabel({ item, size, ang: ang || undefined }), u: ITEMS[item].u, rate, agreed, done, toDo, total, diff, pct, amt: r2(diff * rate), supp: !r, added: !r && !done && wadd.includes(key), flag: Math.abs(pct) > 10 };
  });
}
export function workingTotals(p) {
  const rows = deviationRows(p).map((r) => {
    const item = r.key.split('|')[0];
    return { ...r, lmm: splitAmt(item, r2(r.total * r.rate)), lmmSrc: lmmOf(item).src };
  });
  const lmm = rows.reduce((a, r) => ({ L: r2(a.L + r.lmm.L), M: r2(a.M + r.lmm.M), P: r2(a.P + r.lmm.P) }), { L: 0, M: 0, P: 0 });
  const done = r2(rows.reduce((s, r) => s + r.done * r.rate, 0));
  const toDo = r2(rows.reduce((s, r) => s + r.toDo * r.rate, 0));
  const total = r2(done + toDo);
  const ga = gaFor(p, total, true);
  return { rows, lmm, done, toDo, total, ga, stat: ga.sum, statPct: ga.pct, agreement: contractValue(p) };
}

// General Abstract of a working / work done estimate (tender 2.3.1.1 (c), 2.3.1.2, 2.3.1.7 (A)(b)):
// statutory additions from the master on the works value, seigniorage (pro-rata to the TS estimate),
// lump sums (road cutting, advertisement / tender publication etc.) and price adjustment where applicable.
export function gaFor(p, base, withPA) {
  const g = genAbs(p);
  const add = g.add.map((x) => ({ n: x.n + ' @ ' + x.p + '%', a: r2((base * x.p) / 100) }));
  const pct = g.add.reduce((s, x) => s + x.p, 0);
  const seig = g.part1 ? r2((g.sg.total * base) / g.part1) : 0;
  const ls = ((p.exec && p.exec.wls) || g.ls).map((x) => ({ n: x.n, a: +x.a || 0 }));
  const pa = withPA && paEligible(p).ok ? r2(paRows(p).reduce((s, r) => s + r.adj, 0)) : 0;
  const rows = [...add, { n: 'Seigniorage charges (pro-rata to the TS estimate)', a: seig }, ...ls.map((x) => ({ n: x.n + ' (lump sum)', a: x.a, ls: true })), ...(withPA ? [{ n: 'Price adjustment (materials and labour, if applicable)', a: pa }] : [])];
  return { rows, ls, pct, sum: r2(rows.reduce((s, x) => s + x.a, 0)) };
}

// ---------- EOAT ----------
export function eoatFine(e) {
  const days = e.attrib === 'Contractor' ? +e.days || 0 : 0;
  return { days, fine: r2(days * (+e.dailyRate || 0)) };
}
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + (+n || 0)); return x.toISOString().slice(0, 10); };

// ---------- price adjustment ----------
// Sample monthly indices (base = TS month = 100). Replace with BOCE monthly rates from the backend.
// 'Labour (G.O.35)' is the notified wage rate index; a wage revision is applied from Apr 2026 in the sample.
export const LABOUR_IDX = 'Labour (G.O.35)';
export const MONTHLY = {
  months: ['Jul 2025', 'Oct 2025', 'Jan 2026', 'Apr 2026', 'Jul 2026', 'Oct 2026'],
  idx: {
    'DI pipes': [100, 102.4, 104.1, 106.8, 108.9, 109.6], Cement: [100, 99.1, 101.7, 103.2, 104.8, 107.3], Steel: [100, 96.2, 94.8, 95.5, 97.1, 98.0],
    [LABOUR_IDX]: [100, 100, 100, 108.6, 108.6, 112.4],
  },
};
export const paCategory = (item) => (/^di_k[79]$|^ms_pipe$/.test(item) ? 'DI pipes' : /^pcc/.test(item) || /^vc_/.test(item) ? 'Cement' : null);
export function paEligible(p) {
  const cv = contractValue(p); const months = (p.agr && p.agr.months) || 0;
  const fine = (p.exec && p.exec.eoat || []).some((e) => e.attrib === 'Contractor' && e.step >= CHAINS.eoat1.length);
  return { ok: cv >= 5e6 && months >= 18 && !fine, cv, months, fine };
}
// G.O.35 applies unless the agreement says otherwise
export const go35On = (p) => !(p.exec && p.exec.pa && p.exec.pa.go35 === false);
const beyond5 = (v) => (Math.abs(v) > 5 ? r2(v - Math.sign(v) * 5) : 0);
// One row per measured entry and component: material (cement, steel, PH items) on the material share
// of the rate, and labour (wage revision under G.O.35) on the labour share of the rate.
export function paRows(p) {
  const out = []; const go35 = go35On(p);
  (p.exec ? p.exec.meas : []).forEach((m) => {
    if (!m.month) return;
    const i = MONTHLY.months.indexOf(m.month); if (i < 0) return;
    const q = measQty(m); const rate = rateFor(p, m.key); const s = lmmOf(m.item);
    const add = (comp, cat, share) => {
      const v = r2(MONTHLY.idx[cat][i] - 100); const b = beyond5(v); const base = r2(q * rate * share);
      out.push({ id: m.id + '-' + comp, label: lineLabel(m), comp, cat, month: m.month, q, rate, share: Math.round(share * 100), base, v, beyond: b, adj: r2((base * b) / 100) });
    };
    const cat = paCategory(m.item);
    if (cat && s.M > 0) add('Material', cat, s.M);
    if (go35 && s.L > 0) add('Labour', LABOUR_IDX, s.L);
  });
  return out;
}

// ---------- pending items per role (for the dashboard) ----------
export function execPending(proposals, role) {
  const out = [];
  proposals.filter((p) => p.exec).forEach((p) => {
    const e = p.exec;
    const ch = (name, st, label) => { const c = CHAINS[name]; if (st < c.length && chainRoles(c, st).includes(role)) out.push({ p, label }); };
    if (e.emb && e.emb.step < 3) ch('emb', e.emb.step, 'e-MBook issue');
    e.bills.forEach((b) => ch('bill', b.step, b.no));
    if (e.wk && e.wk.step > 0) ch('wk', e.wk.step, 'Working estimate');
    if (e.dev && e.dev.step > 0) ch('dev', e.dev.step, 'Deviation statement');
    (e.eoat || []).forEach((x) => ch(x.n > 1 ? 'eoatN' : 'eoat1', x.step, 'EOAT ' + x.no));
    if (e.pa && e.pa.step > 0) ch('pa', e.pa.step, 'Price adjustment');
    if (e.slip && e.slip.step > 0) ch('slip', e.slip.step, 'Work slip');
    const pc = pendingChecks(p);
    if (role === 'DGM' && pc.dgm) out.push({ p, label: pc.dgm + ' measurements to check' });
    if (role === 'GM' && pc.gm) out.push({ p, label: pc.gm + ' test checks' });
    if (role === 'CGM' && pc.cgm) out.push({ p, label: pc.cgm + ' super checks' });
  });
  return out;
}
