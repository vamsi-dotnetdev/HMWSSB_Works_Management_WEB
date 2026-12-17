// Estimate engine: quantities, size-wise rates, pipeline quick-add rules,
// abstract, seigniorage, lead chart and General Abstract.
// Pure functions – the same rules can later move to the backend unchanged.

import RATES from '../data/rates-2025-26.json';
import { dimsOf, DEPTH, PIPES, STAT0 } from './constants.js';
import { r2, inr, uid } from './format.js';
import { isLL, routeLen } from './geo.js';

export const D = RATES;

// Item catalogue keyed by id. Items approved through rate requests are added at runtime.
export const ITEMS = {};
RATES.items.forEach((i) => { ITEMS[i.id] = i; });
export const addItem = (it) => { ITEMS[it.id] = it; };
export const itemList = () => Object.values(ITEMS);
export const groupsList = () => { const g = []; itemList().forEach((i) => { if (!g.includes(i.g)) g.push(i.g); }); return g; };

// Seigniorage rates (G.O.Ms.No.14) per cum
export const SEIG = {
  metal: RATES.seig.find((s) => /Building Stone/.test(s.n)).cum,
  sand: RATES.seig.find((s) => /Sand \(others\)/.test(s.n)).cum,
  gravel: RATES.seig.find((s) => /Gravel/.test(s.n)).cum,
  // bricks (brick earth, per cum), granite flooring slabs (per cum) and Shahabad / limestone slabs (per sqm)
  brick: RATES.seig.find((s) => /Ordinary Earth/.test(s.n)).cum,
  granite: RATES.seig.find((s) => /Gangsaw/.test(s.n)).cum,
  slab: RATES.seig.find((s) => /Limestone Slabs/.test(s.n)).cum,
};

export const hasSizes = (it) => it.s.length > 1 || it.s[0].s !== '—';
export const uniqueSizes = (it) => { const seen = []; it.s.forEach((s) => { if (!seen.includes(s.s)) seen.push(s.s); }); return seen; };
export const sizeOptionLabel = (v) => (/^\d+$/.test(v) ? v + ' mm' : /x/.test(v) ? v + ' mm' : v);
export const anglesFor = (it, size) => it.s.filter((s) => s.s === size && s.a).map((s) => s.a);

export function sizeRec(it, l) { return it.s.find((x) => x.s === l.size && (!x.a || x.a === l.ang)) || null; }
// master rate of the line's item and variant today
export function masterRate(l) { const it = ITEMS[l.item]; const s = it && sizeRec(it, l); return s ? s.r : 0; }
// rate used in the estimate: the snapshot taken when the line was priced (rate, SoR edition, price date),
// so a later change in the master does not silently change a prepared or sanctioned estimate
export function rateOf(l) { return l.snap && l.snap.r != null ? l.snap.r : masterRate(l); }
export const lineKey = (l) => l.item + '|' + l.size + '|' + (l.ang || '');
export function snapOf(l, p, at) { return { r: masterRate(l), ed: (p && p.sor) || '2025-26', pd: (p && p.pd) || '', at: at || new Date().toISOString().slice(0, 16).replace('T', ' ') }; }

export function qty(l) {
  if (l.q != null) return r2(l.q);
  const d = dimsOf(ITEMS[l.item]);
  let q = +l.N || 0;
  if (d.includes('L')) q *= +l.L || 0;
  if (d.includes('B')) q *= +l.B || 0;
  if (d.includes('D')) q *= +l.D || 0;
  return r2(q);
}

export function sizeTxt(it, l) {
  if (!l.size || l.size === '—') return '';
  if (it && it.cat) return l.size; // SoR catalogue variant labels are shown as written
  if (l.ang) return l.size + ' mm × ' + l.ang;
  if (/^\d+$/.test(l.size)) return l.size + ' mm' + (/OD/.test(it.sl) ? ' OD' : '');
  if (/x/.test(l.size)) return l.size + ' mm';
  return l.size + (/mm|plate/.test(l.size) ? '' : ' mm');
}

export function abstract(lines) {
  const m = new Map();
  lines.forEach((l) => {
    const k = l.item + '|' + l.size + '|' + (l.ang || '');
    if (!m.has(k)) m.set(k, { item: l.item, size: l.size, ang: l.ang, it: ITEMS[l.item], q: 0, rate: rateOf(l) });
    m.get(k).q += qty(l);
  });
  const order = Object.keys(ITEMS);
  return [...m.values()]
    .map((r) => ({ ...r, q: r2(r.q), amt: r2(r2(r.q) * r.rate) }))
    .sort((a, b) => order.indexOf(a.item) - order.indexOf(b.item) || (parseFloat(a.size) || 0) - (parseFloat(b.size) || 0));
}

export function seigniorage(lines) {
  const m = { metal: 0, sand: 0, gravel: 0, brick: 0, granite: 0, slab: 0 };
  let each = 0, nEach = 0;
  lines.forEach((l) => {
    const it = ITEMS[l.item]; const q = qty(l);
    for (const k in it.min) m[k] += q * it.min[k];
    if (l.item === 'mh_pre') { each += q * 150; nEach += q; }
  });
  // the five mineral groups of tender 2.1.1.7: gravel, sand, metal (stone sand, coarse aggregate, stone kaddies), bricks, flooring
  const rows = [['Metal / stone (incl. stone sand, coarse aggregate, stone kaddies)', m.metal, SEIG.metal], ['Sand (fine aggregate)', m.sand, SEIG.sand], ['Gravel / morrum', m.gravel, SEIG.gravel],
    ['Bricks (brick earth)', m.brick, SEIG.brick], ['Flooring – granite slabs', m.granite, SEIG.granite], ['Flooring – Shahabad / limestone slabs', m.slab, SEIG.slab, 'Sqm']]
    .map(([n, q, r, u]) => ({ n, q: r2(q), r, a: r2(q * r), u }));
  if (nEach) rows.push({ n: 'RCC precast chambers (per client statement)', q: nEach, r: 150, a: each, u: 'Each' });
  const sub = r2(rows.reduce((s, r) => s + r.a, 0));
  const smet = r2(sub * 0.3), dmet = r2(sub * 0.02), ls = r2(sub * 0.1);
  return { rows, sub, smet, dmet, ls, total: Math.round(sub + smet + dmet + ls) };
}

// General Abstract: Part I + Part II (reimbursable) + Part III (LS provisions) + rounding
export function genAbs(p) {
  const rows = abstract(p.lines);
  const part1 = r2(rows.reduce((s, r) => s + r.amt, 0));
  const sg = seigniorage(p.lines);
  const add = (p.stat || STAT0).filter((s) => s.on).map((s) => ({ ...s, a: r2((part1 * s.p) / 100) }));
  const ls = (p.ls || []).map((x) => ({ ...x, a: +x.a || 0 }));
  const pre = part1 + add.reduce((s, x) => s + x.a, 0) + sg.total + ls.reduce((s, x) => s + x.a, 0);
  const step = p.round || 100000;
  const total = Math.ceil(pre / step) * step;
  return { rows, part1, sg, add, ls, round: r2(total - pre), total };
}
export const totalOf = (p) => genAbs(p).total;

// Pipeline quick-add: one pipe material + diameter (mm) + length -> full set of items
export function buildPipeline(o) {
  const P = PIPES.find((x) => x.id === o.mat);
  const L = +o.len || 0, dia = +o.dia;
  const lines = [];
  const g = `${P.label} · ${o.dia} mm · ${inr(L, 0)} m`;
  const push = (item, size, f) => {
    const it = ITEMS[item]; if (!it) return;
    if (size !== '—' && !it.s.some((s) => s.s === String(size))) return;
    lines.push({ uid: uid(), grp: g, item, size: String(size), N: 1, L: 0, B: 0, D: 0, ...f });
  };
  const bt = +o.bt || 0, cc = +o.cc || 0, wbm = +o.wbm || 0, rock = +o.rock || 0;
  if (P.kind === 'small') {
    push('lay_small', dia, { L, rule: 'Rate includes 0.6 m excavation & testing' });
    if (bt) push('bt_cut', '—', { L: r2((L * bt) / 100), B: 0.45, D: 0.15, rule: `BT surface on ${bt}% of length` });
    if (cc) push('cc_cut', '—', { L: r2((L * cc) / 100), B: 0.45, D: 0.15, rule: `CC surface on ${cc}% of length` });
    push('barric', '—', { L });
    return lines;
  }
  const W = P.kind === 'di' ? r2(dia / 1000 + 0.6) : r2(Math.max(0.45, dia / 1000 + 0.3));
  const Dp = +o.depth || (P.kind === 'di' ? DEPTH[dia] || 1.2 : 0.9);
  if (bt) push('bt_cut', '—', { L: r2((L * bt) / 100), B: W, D: 0.15, rule: `BT surface on ${bt}% of length` });
  if (cc) push('cc_cut', '—', { L: r2((L * cc) / 100), B: W, D: 0.15, rule: `CC surface on ${cc}% of length` });
  if (wbm) push('wbm_cut', '—', { L: r2((L * wbm) / 100), B: W, D: 0.15, rule: `WBM surface on ${wbm}% of length` });
  const rockL = r2((L * rock) / 100), soilL = r2(L - rockL);
  push('ew_mech', '—', { L: soilL, B: W, D: Dp, rule: `Trench width = pipe ${P.kind === 'di' ? '+ 0.6' : '+ 0.3'} m; depth ${Dp} m` });
  if (rockL) push('rock_nb', '—', { L: rockL, B: W, D: Dp, rule: `${rock}% of length in hard rock (blasting prohibited)` });
  push('barric', '—', { L });
  if (P.kind === 'di') {
    push(o.mat, dia, { L });
    push('low_di', dia, { L });
    const j = Math.ceil(L / 5.5);
    push('jnt_rg', dia, { N: j, rule: '1 joint per 5.5 m pipe length' });
    push('gasket', dia, { N: j, rule: 'One gasket per joint' });
    push('ci_spec', '—', { N: r2(L * 0.45), rule: 'Specials: 15% of length × 3 kg/m' });
    push('cut_di', dia, { N: Math.max(1, Math.round(L * 0.03)), rule: '3 cuts per 100 m' });
    const v = Math.max(1, Math.round(L / 400));
    push('sv_di', dia, { N: v, rule: '1 sluice valve per 400 m' });
    push('low_sv', dia, { N: v });
    push('jnt_fl', dia, { N: 2 * v, rule: '2 flanged joints per valve' });
    if (dia <= 200) push('vc_200', '—', { N: v });
    else if (dia <= 400) push('vc_400', '—', { N: v });
  } else {
    push('hdpe_sup', dia, { L });
    push('lay_hdpe', dia, { L });
  }
  const pipeVol = r2((Math.PI / 4) * (dia / 1000) ** 2 * L), exc = W * Dp * L, rockVol = r2(rockL * W * Dp);
  if (rockVol) push('gravel', '—', { L: rockL, B: W, D: Dp, rule: 'Rock reach refilled with gravel' });
  push('refill', '—', { q: r2(exc - rockVol - pipeVol), rule: 'Excavation − rock reach − pipe volume' });
  push('carting', '—', { q: r2(rockVol + pipeVol), rule: 'Rock + soil displaced by pipe' });
  return lines;
}

// Lead chart: at-site rate = (basic + conveyance after 1 km initial lead − 13.615% OH) × 1.10615
export function leadCalc(x) {
  const col = /stone sand|Rock sand|Quarry|metal|chips/i.test(x.m) ? 1 : 0;
  const km = +x.km || 0;
  let conv;
  if (km <= 5) conv = RATES.slab[Math.max(0, Math.ceil(km) - 1)][col];
  else if (km <= 30) conv = RATES.slab[4][col] + (Math.ceil(km) - 5) * 18;
  else conv = RATES.slab[4][col] + 25 * 18 + (Math.ceil(km) - 30) * 15;
  const net0 = r2(conv - RATES.slab[0][col]);
  const ded = r2(net0 - net0 / 1.13615);
  const net = r2(net0 - ded);
  // blasting, crushing and loading / unloading charges entered by the estimate-preparing officer (tender 2.1.1.3)
  const extra = (+x.bl || 0) + (+x.cr || 0) + (+x.lu || 0);
  const band = km <= 5 ? '0–5 km' : km <= 30 ? '5–30 km' : '> 30 km';
  return { conv: net0, ded, net, extra, band, site: r2((x.basic + net + extra) * 1.10615) };
}

// GIS: length of the drawn route in metres (real lat/lng points; older schematic x/y points use SCALE)
export const SCALE = 2.5;
export function gisLen(pts) {
  if (pts.length && isLL(pts[0])) return r2(routeLen(pts.filter(isLL)));
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return r2(s * SCALE);
}
