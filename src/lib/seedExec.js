// Sample execution data for works whose agreement is concluded (prototype only)

import { ITEMS } from './estimate.js';
import { dimsOf } from './constants.js';
import { keyOf, CHAINS, MONTHLY } from './execution.js';
import { lowestBid } from './workflow.js';
import { uid, daysAgo, r2 } from './format.js';

const day = (n) => daysAgo(n).slice(0, 10);
const hist = (chain, upto, start) => CHAINS[chain].slice(0, upto).map(([r, t], i) => ({ s: i, by: r.split('/')[0], act: i === 0 ? 'Submitted' : 'Approved', at: daysAgo(start - i * 2), rem: t }));

export function newExec(p) {
  return {
    pct: lowestBid(p).q, agency: (lowestBid(p).n || 'M/s Alpha Infra Works').replace(/^Bidder \d+ – /, ''),
    emb: null, meas: [], start: '', slaDays: 180, completedOn: '', closed: false,
    safety: { forms: [], incidents: [], penalties: [] }, qc: [], gp: [], bills: [],
    tbd: {}, wk: { step: 0, hist: [] }, dev: { step: 0, hist: [], just: {} }, eoat: [], pa: { step: 0, hist: [] }, slip: { step: 0, hist: [], rem: {} },
    bgValidTill: '', fsdReleased: false, emdRelease: '',
  };
}

// one measurement from an estimate line, scaled by fraction f
function measFrom(l, f, ref, ago, chk, month) {
  const d = dimsOf(ITEMS[l.item]);
  const m = { id: uid(), key: keyOf(l), item: l.item, size: l.size, ang: l.ang, N: l.N, L: l.L, B: l.B, D: l.D, ref, date: daysAgo(ago), geo: [r2(17.39 + Math.random() * 0.03), r2(78.55 + Math.random() * 0.03)], by: 'Manager', photos: 3, accepted: true, chk: { dgm: null, gm: null, cgm: null }, strikes: [], bill: null, month: month || 'Jul 2026' };
  if (l.q != null) m.q = r2(l.q * f);
  else if (d.includes('L')) m.L = r2(l.L * f);
  else m.N = ITEMS[l.item].u === 'Kg' ? r2(l.N * f) : Math.max(1, Math.round(l.N * f));
  if (chk >= 1) m.chk.dgm = daysAgo(ago - 2);
  if (chk >= 2) { m.chk.gm = daysAgo(ago - 4); m.chk.cgm = daysAgo(ago - 5); }
  return m;
}

const SAFETY_OK = (type, ago, by) => ({ id: uid(), type, at: daysAgo(ago), by, ppe: true, barricade: true, contacts: true, hazard: '', resolved: true, debris: type === 'Completion safety review', restoration: type === 'Completion safety review', flush: type === 'Completion safety review' });

export function attachExecution(proposals) {
  const find = (n) => proposals.find((p) => p.id === 'WM/2026-27/' + n);

  // 1) Completed and closed work (house service connections, Tarnaka)
  const a = find('0105');
  if (a) {
    const e = newExec(a); a.exec = e;
    e.emb = { id: 'EMB/' + a.id + '/01', step: 3, hist: hist('emb', 3, 120) };
    e.start = day(110); e.slaDays = 90; e.completedOn = day(40); e.closed = true; e.bgValidTill = day(-700); e.emdRelease = day(-690);
    e.meas = [...a.lines.map((l) => measFrom(l, 0.5, 'Lanes 1–8', 90, 2, 'Oct 2025')), ...a.lines.map((l) => measFrom(l, 0.5, 'Lanes 9–16', 55, 2, 'Oct 2025'))];
    e.meas.forEach((m, i) => { m.bill = i < a.lines.length ? 'Part bill 1' : 'Final bill'; });
    e.bills = [{ no: 'Part bill 1', final: false, ids: e.meas.slice(0, a.lines.length).map((m) => m.id), step: 6, hist: hist('bill', 6, 80), paidOn: day(70) },
      { no: 'Final bill', final: true, ids: e.meas.slice(a.lines.length).map((m) => m.id), step: 6, hist: hist('bill', 6, 35), paidOn: day(25) }];
    e.safety.forms = [SAFETY_OK('Construction safety check', 108, 'SPT'), SAFETY_OK('Ongoing safety inspection', 75, 'SPT'), SAFETY_OK('Completion safety review', 41, 'Manager')];
    e.qc = [{ id: uid(), kind: 'In-house', test: 'Hydraulic pressure test – HSC lines', item: 'lay_small', at: daysAgo(50), by: 'DGM', result: 'Pass', value: '10 kg/cm² held 30 min', report: true },
      { id: uid(), kind: 'Third-party', test: 'Material & workmanship inspection', item: '', at: daysAgo(45), by: 'Third-party QC agency', result: 'Pass', value: 'Satisfactory', report: true }];
    e.slip = { step: 3, hist: hist('slip', 3, 38), rem: {} };
    e.wk = { step: 4, hist: hist('wk', 4, 39) };
  }

  // 2) Work in progress with an open safety hazard (DI K7 distribution, Uppal 2A)
  const b = find('0113');
  if (b) {
    const e = newExec(b); b.exec = e;
    e.emb = { id: 'EMB/' + b.id + '/01', step: 3, hist: hist('emb', 3, 75) };
    e.start = day(70); e.slaDays = 180; e.bgValidTill = day(-22); e.emdRelease = '';
    const first = b.lines.map((l) => measFrom(l, 0.4, 'Ch. 0 – 360 m', 50, 2, 'Oct 2026'));
    first.forEach((m) => { m.bill = 'Part bill 1'; });
    const second = b.lines.map((l, i) => measFrom(l, 0.25, 'Ch. 360 – 585 m', 12, i % 3 === 0 ? 0 : 1, 'Oct 2026'));
    second.forEach((m, i) => { if (i % 5 === 0) m.accepted = false; });
    e.meas = [...first, ...second];
    e.bills = [{ no: 'Part bill 1', final: false, ids: first.map((m) => m.id), step: 6, hist: hist('bill', 6, 40), paidOn: day(28) }];
    e.safety.forms = [SAFETY_OK('Construction safety check', 69, 'SPT'),
      { ...SAFETY_OK('Ongoing safety inspection', 6, 'SPT'), hazard: 'Water logging in open excavation at Ch. 420 m; no dewatering pump at site', resolved: false }];
    e.safety.incidents = [{ id: uid(), at: daysAgo(6), type: 'Unsafe condition', desc: 'Water logging in trench at Ch. 420 m – risk of trench collapse', notified: 'GM, Safety Officer', status: 'Open' }];
    e.qc = [{ id: uid(), kind: 'In-house', test: 'Hydraulic pressure test – 150 mm DI, Ch. 0–360 m', item: 'di_k7', at: daysAgo(30), by: 'DGM', result: 'Pass', value: '1.5 × working pressure held 2 h', report: true },
      { id: uid(), kind: 'Third-party', test: 'Pipe laying alignment & bedding inspection', item: 'di_k7', at: '', by: 'Third-party QC agency', result: 'Pending', value: '', report: false }];
    const gp = (key, issued, gpNo, indent, po, batch) => ({ key, gp: gpNo, indent, issued, po, batch, hsn: '7303', contact: 'Supplier service desk 040-2700 0000 (sample)', ret: 0 });
    e.gp = [gp('di_k7|150|', 950, 'GP/ST-4/2026/1182', 'IND/S-Uppal/2026/311', 'PO/HMW/2026/0457', 'B-150-0926'),
      gp('di_k7|100|', 1200, 'GP/ST-4/2026/1183', 'IND/S-Uppal/2026/312', 'PO/HMW/2026/0457', 'B-100-0926'),
      gp('sv_di|150|', 1, 'GP/ST-4/2026/1190', 'IND/S-Uppal/2026/318', 'PO/HMW/2026/0461', 'V-150-0711')];
  }

  // 3) High-value 18-month work: deviation, EOAT, price adjustment (300 mm feeder main)
  const c = find('0114');
  if (c) {
    c.agr = { ...(c.agr || {}), months: 18 };
    const e = newExec(c); c.exec = e;
    e.emb = { id: 'EMB/' + c.id + '/01', step: 3, hist: hist('emb', 3, 400) };
    e.start = day(395); e.slaDays = 540; e.bgValidTill = day(-260);
    const months = MONTHLY.months.slice(1);
    e.meas = [];
    months.forEach((mo, i) => {
      const ago = 360 - i * 75;
      c.lines.forEach((l) => e.meas.push(measFrom(l, i < 4 ? 0.2 : 0.12, `Stretch ${i + 1}`, ago, 2, mo)));
    });
    // extra rock met at site and a supplemental 22½° bend (not in Schedule A)
    const rock = c.lines.find((l) => l.item === 'rock_nb');
    if (rock) e.meas.push(measFrom(rock, 0.45, 'Stretch 5 – sheet rock met', 40, 1, 'Oct 2026'));
    e.meas.push({ ...measFrom({ item: 'di_bend', size: '300', ang: '22½°', N: 6 }, 1, 'Crossing at Mallapur nala', 38, 1, 'Oct 2026'), key: 'di_bend|300|22½°' });
    e.meas.forEach((m, i) => { if (i < c.lines.length * 2) m.bill = i < c.lines.length ? 'Part bill 1' : 'Part bill 2'; });
    const b3 = e.meas.slice(c.lines.length * 2, c.lines.length * 4).map((m) => m.id);
    e.meas.forEach((m) => { if (b3.includes(m.id)) m.bill = 'Part bill 3'; });
    e.bills = [{ no: 'Part bill 1', final: false, ids: e.meas.slice(0, c.lines.length).map((m) => m.id), step: 6, hist: hist('bill', 6, 280), paidOn: day(270) },
      { no: 'Part bill 2', final: false, ids: e.meas.slice(c.lines.length, c.lines.length * 2).map((m) => m.id), step: 6, hist: hist('bill', 6, 200), paidOn: day(190) },
      { no: 'Part bill 3', final: false, ids: b3, step: 3, hist: hist('bill', 3, 20) }];
    e.safety.forms = [SAFETY_OK('Construction safety check', 393, 'SPT'), SAFETY_OK('Ongoing safety inspection', 200, 'SPT'), SAFETY_OK('Ongoing safety inspection', 30, 'SPT')];
    e.safety.penalties = [{ id: uid(), type: 'Barricading / night lighting missing', amt: 10000, at: daysAgo(30), by: 'DGM', reason: 'Open trench without lights at Ch. 1.9 km', recovered: false }];
    e.qc = [{ id: uid(), kind: 'In-house', test: 'Hydraulic pressure test – 300 mm DI, stretches 1–4', item: 'di_k7', at: daysAgo(120), by: 'DGM', result: 'Pass', value: '1.5 × working pressure held 2 h', report: true },
      { id: uid(), kind: 'In-house', test: 'Concrete cube strength – valve chambers (28 days)', item: 'vc_400', at: daysAgo(90), by: 'DGM', result: 'Pass', value: '21.4 N/mm² (M20)', report: true },
      { id: uid(), kind: 'Third-party', test: 'Pipe laying, jointing & bedding inspection', item: 'di_k7', at: daysAgo(60), by: 'Third-party QC agency', result: 'Pass', value: 'Satisfactory', report: true }];
    e.tbd = {};
    e.dev = { step: 1, hist: hist('dev', 1, 9), just: { 'rock_nb|—|': 'Sheet rock met between Ch. 1.6 and 2.1 km, not visible in trial pits.', 'di_bend|300|22½°': 'Alignment changed at Mallapur nala crossing as directed by CDC.' } };
    e.eoat = [{ no: 'EOAT-1', n: 1, from: '', days: 45, reason: 'GHMC road-cutting permission for the Mallapur stretch received late', attrib: 'Department', dailyRate: 5000, step: 1, hist: hist('eoat1', 1, 7) }];
  }

  [a, b, c].forEach((x) => { if (x && x.exec) { x.exec.gisCount = x.exec.meas.length; x.exec.gisAt = daysAgo(3); } });
  if (c && c.exec) c.exec.steel = [{ id: uid(), member: 'Sluice valve chamber – base slab', dia: 12, nos: 28, len: 2.6, kg: r2((144 / 162) * 28 * 2.6), at: daysAgo(150) }, { id: uid(), member: 'Sluice valve chamber – roof slab', dia: 10, nos: 32, len: 2.4, kg: r2((100 / 162) * 32 * 2.4), at: daysAgo(140) }];

  // 4) Agreement concluded, e-MBook issue awaiting GM (manholes, Moula Ali)
  const d = find('0116');
  if (d) {
    const e = newExec(d); d.exec = e;
    e.emb = { id: '', step: 2, hist: hist('emb', 2, 4) };
  }
  return proposals;
}
