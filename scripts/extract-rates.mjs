// Builds src/data/rates-2025-26.json from the client's SoR workbook.
// Usage:  npm run extract-rates -- "<path to Data_2025-26_July2025 (dt.30.08.2025).xls>" [output.json]
// Row / column numbers below are 0-based (Excel row 5 = index 4, column A = 0).

import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

const SRC = process.argv[2];
const OUT = process.argv[3] || path.join(path.dirname(new URL(import.meta.url).pathname), '../src/data/rates-2025-26.json');
if (!SRC) { console.error('Usage: npm run extract-rates -- <workbook.xls> [output.json]'); process.exit(1); }

const wb = XLSX.read(fs.readFileSync(SRC), { type: 'buffer' });
const sheet = (n) => { const ws = wb.Sheets[n]; if (!ws) throw new Error('Sheet not found: "' + n + '"'); return ws; };
const cell = (ws, r, c) => { const x = ws[XLSX.utils.encode_cell({ r, c })]; return x ? x.v : ''; };
const isNum = (v) => typeof v === 'number';
const num = (v) => (isNum(v) ? parseFloat(v.toFixed(2)) : null); // exact-decimal rounding to 2 places
const mm = (t) => { const m = /(\d+)\s*mm/i.exec(String(t)); return m ? +m[1] : null; };
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);

const items = [];
function add(id, g, n, u, sizes, src, { note = '', sl = 'Dia (mm)', min = {}, dims = null } = {}) {
  const s = sizes.filter((x) => x.r && x.r > 0);
  if (!s.length) throw new Error('No sizes for ' + id);
  items.push({ id, g, n, u, sl, s, src, note, min, dims });
}

// ---- KEY DATA MAIN: per-diameter master rates (Excel rows 5..15) ----
const k = sheet('KEY DATA MAIN ');
const krows = range(4, 15).map((r) => {
  const lab = String(cell(k, r, 0)).replace('.0', '');
  const m = /(\d+)$/.exec(lab);
  return [m ? +m[1] : null, r];
});
const kcol = (col) => krows.filter(([, r]) => isNum(cell(k, r, col)) && cell(k, r, col)).map(([d, r]) => ({ s: String(d), r: num(cell(k, r, col)) }));
const kv = (row, col) => num(cell(k, row - 1, col)); // Excel row number
const KD = 'KEY DATA MAIN · CSSR 2025-26 (Jul 2025)';

add('di_k7', 'Pipes – supply', 'Supply of DI K7 pipes (IS 8329) incl. transport, inspection, GST & storage', 'Rmt', kcol(9), KD);
add('di_k9', 'Pipes – supply', 'Supply of DI K9 pipes (IS 8329) incl. transport, inspection, GST & storage', 'Rmt', kcol(8), KD);
add('low_di', 'Pipes – laying', 'Lowering CI / DI pipes & fittings with S/S ends', 'Rmt', kcol(1), KD);
add('jnt_rg', 'Pipes – laying', 'Jointing CI / DI pipes with rubber gaskets (excl. gasket)', 'Joint', kcol(3), KD);
add('gasket', 'Pipes – laying', 'Cost of rubber gaskets (BIS 5382) incl. GST & storage', 'Each', kcol(7), KD);
add('jnt_fl', 'Pipes – laying', 'Jointing CI / DI pipes & valves with flanged ends incl. bolts, nuts, insertion', 'Joint', kcol(5), KD);
add('sv_di', 'Valves', 'DI D/F sluice valve PN10 (IS 3896) incl. transport, GST & storage', 'Each', kcol(12), KD);
add('bfv_di', 'Valves', 'DI D/F butterfly valve PN10 (IS 3896) incl. transport, GST & storage', 'Each', kcol(13), KD);
add('low_sv', 'Valves', 'Lowering CI sluice valve (labour charges)', 'Each', kcol(6), KD);
add('uproot', 'Pipes – dismantling', 'Uprooting CI pipes by melting lead, loosening joints, separating', 'Rmt', kcol(10), KD);

const ph = sheet('public health engineering rates');
const phRows = (a, b) => range(a, b).map((r) => [mm(cell(ph, r, 1)), cell(ph, r, 3)]).filter(([d, v]) => d && isNum(v)).map(([d, v]) => ({ s: String(d), r: num(v) }));
add('cut_di', 'Pipes – dismantling', 'Cutting CI / DI pipes without water in mains', 'Each cut', [...kcol(14), ...phRows(169, 176)], KD + ' / PHE SoR item 22');

const hd = range(26, 33).filter((r) => isNum(cell(k, r, 15))).map((r) => ({ s: String(Math.trunc(cell(k, r, 15))), r: num(cell(k, r, 16)) }));
add('hdpe_sup', 'Pipes – supply', 'Supply of HDPE PE-100 pipes, 6 kg/cm² (OD) incl. transport, GST & storage', 'Rmt', hd, KD, { sl: 'OD (mm)' });
const rl = range(26, 31).map((r) => [mm(cell(k, r, 17)), cell(k, r, 19)]).filter(([d, v]) => d && isNum(v)).map(([d, v]) => ({ s: String(d), r: num(v) }));
add('low_rcc', 'Pipes – laying', 'Lowering RCC S/S pipes (NP2/NP3) incl. testing & rubber ring', 'Rmt', rl, KD);

const PH = 'PHE SoR 2025-26';
add('lay_small', 'Pipes – laying', 'Lowering, laying & jointing PVC / HDPE / MDPE pipes incl. excavation (0.6 m) & testing', 'Rmt', phRows(113, 118), PH + ' item 12(b)', { sl: 'OD (mm)' });
add('lay_hdpe', 'Pipes – laying', 'Laying & jointing HDPE pipes by butt-fusion welding in ready trench (IS 7634-II)', 'Rmt', phRows(127, 143), PH + ' item 15', { sl: 'OD (mm)' });
add('fix_av', 'Valves', 'Labour for fixing air valves incl. boring & threading the main', 'Each', phRows(150, 152), PH + ' item 17');
add('fix_dav', 'Valves', 'Labour for fixing double air valves / kinetic air valves', 'Each', phRows(154, 159), PH + ' item 18');

// ---- RCC pipes (ex-factory) ----
const rc = sheet('RCC PIPES SOR');
for (const [col, cls] of [[3, 'NP2'], [4, 'NP3'], [5, 'NP4']]) {
  const out = range(4, 28).map((r) => [mm(cell(rc, r, 1)), cell(rc, r, col)]).filter(([d, v]) => d && isNum(v)).map(([d, v]) => ({ s: String(d), r: num(v) }));
  add('rcc_' + cls.toLowerCase(), 'Pipes – supply', `RCC spun plain-ended pipes ${cls} class (IS 458) – ex-factory, excl. transport & taxes`, 'Rmt', out, 'RCC PIPES SOR 2025-26');
}

// ---- MS pipes (sheet labelled SoR 2024-25) ----
const ms = sheet('MS Pipes'); const msOut = []; const seen = new Set();
const msRows = XLSX.utils.decode_range(ms['!ref']).e.r + 1;
for (const r of range(5, msRows)) {
  const d = cell(ms, r, 0), t = cell(ms, r, 2), v = cell(ms, r, 16);
  if (isNum(d) && isNum(v) && v > 0) {
    const lab = isNum(t) ? `${Math.trunc(d)} (${Math.trunc(t)} mm plate)` : String(Math.trunc(d));
    if (seen.has(lab)) continue;
    seen.add(lab); msOut.push({ s: lab, r: num(v) });
  }
}
add('ms_pipe', 'Pipes – supply', 'MS pipes (IS 3589) with CM lining 15 mm – supply & delivery', 'Rmt', msOut, 'MS Pipes sheet', { note: 'Sheet header reads "SoR 2024-25" – to be confirmed by HMWSSB' });

// ---- DI fittings (Material Data) ----
const md = sheet('Material Data');
const MD = 'Material Data · Data rates 2025-26';
const mdRows = (a, b, nc, rcol, re) => range(a, b).map((r) => {
  const m = re.exec(String(cell(md, r, nc))); const v = cell(md, r, rcol);
  return m && isNum(v) ? { s: m[1].trim().split(/\s*[xX]\s*/).join(' x '), r: num(v), w: num(cell(md, r, nc + 1)) } : null;
}).filter(Boolean);
add('di_taper', 'Fittings (DI)', 'DI double-socket taper (reducer)', 'Each', mdRows(19, 40, 2, 12, /(\d+\s*[xX]\s*\d+)/), MD, { sl: 'Size (mm × mm)' });
add('di_tee', 'Fittings (DI)', 'DI all-socket tee', 'Each', mdRows(44, 86, 1, 10, /(\d+x\d+x\d+)/i), MD, { sl: 'Size (mm × mm × mm)' });
const bends = range(90, 131).map((r) => {
  const m = /^\s*(\d+)\s*x\s*([\d /½]+?)\s+DI/.exec(String(cell(md, r, 1))); const v = cell(md, r, 11);
  if (!m || !isNum(v)) return null;
  const ang = m[2].trim().replace('11 1/4', '11¼').replace('22 1/2', '22½');
  return { s: m[1], a: ang + '°', r: num(v), w: num(cell(md, r, 2)) };
}).filter(Boolean);
add('di_bend', 'Fittings (DI)', 'DI double-socket bend', 'Each', bends, MD);
const mdSimple = (a, b) => range(a, b).map((r) => ({ s: String(mm(cell(md, r, 1))), r: num(cell(md, r, 11)), w: num(cell(md, r, 2)) }));
add('di_collar', 'Fittings (DI)', 'DI plain collar (Tyton)', 'Each', mdSimple(164, 174), MD);
add('mj_collar', 'Fittings (DI)', 'Mechanical-joint (MJ) collar', 'Each', mdSimple(179, 189), MD);
add('fl_socket', 'Fittings (DI)', 'DI flanged-socket tail piece', 'Each', mdSimple(135, 145), MD);
add('fl_spigot', 'Fittings (DI)', 'DI flanged-spigot tail piece', 'Each', mdSimple(150, 160), MD);
add('mh_cover', 'Manholes & chambers', 'SFRC manhole frame & cover for water supply', 'Each',
  [['MD-10 · 500', 9], ['HD-20 · 500', 10], ['EHD-35 · 560', 11]].map(([g, r]) => ({ s: g, r: num(cell(md, r, 8)) })), 'Material Data · Issue rates 2025-26', { sl: 'Grade · clear opening (mm)' });

// ---- single-rate civil items (Excel row, column index) ----
const one = (v) => [{ s: '—', r: v }];
const civil = [
  ['bt_cut', 'Road cutting & restoration', 'Cutting open BT road surface (pipeline trench)', 'Cum', kv(16, 3), {}, 'LBD'],
  ['cc_cut', 'Road cutting & restoration', 'Cutting open CC road surface (pipeline trench)', 'Cum', kv(17, 3), {}, 'LBD'],
  ['wbm_cut', 'Road cutting & restoration', 'Cutting WBM / WMM road surface', 'Cum', kv(18, 3), {}, 'LBD'],
  ['barric', 'Road cutting & restoration', 'Barricading, boarding, lighting & watching (trench up to 2 m)', 'Rmt', kv(19, 3), {}, 'L'],
  ['ew_mech', 'Earthwork', 'Earthwork excavation in loamy & clayey soils by mechanical means incl. backfilling', 'Cum', kv(28, 6), {}, 'LBD'],
  ['ew_man', 'Earthwork', 'Earthwork excavation in loamy & clayey soils by manual means incl. backfilling', 'Cum', kv(27, 6), {}, 'LBD'],
  ['rock_bl', 'Earthwork', 'Excavation in hard rock requiring blasting, mechanical means (excl. backfill)', 'Cum', kv(29, 6), {}, 'LBD'],
  ['rock_nb', 'Earthwork', 'Excavation in hard rock, blasting prohibited, manual means (excl. backfill)', 'Cum', kv(30, 6), {}, 'LBD'],
  ['gravel', 'Earthwork', 'Supply & filling of gravel in trenches', 'Cum', kv(20, 3), { gravel: 1.0 }, 'LBD'],
  ['qdust', 'Earthwork', 'Supply & filling of quarry dust / quarry spalling', 'Cum', kv(22, 3), { metal: 1.0 }, 'LBD'],
  ['refill', 'Earthwork', 'Refilling trenches with excavated soil', 'Cum', kv(20, 7), {}, 'LBD'],
  ['carting', 'Earthwork', 'Carting surplus earth up to 8 km lead', 'Cum', kv(21, 3), {}, 'LBD'],
  ['shoring', 'Earthwork', 'Shoring & strutting for pipeline trenches', 'Sqm', kv(27, 14), {}, 'LB'],
  ['bail5', 'Earthwork', 'Bailing out water with oil-engine pump set, 5 HP', 'Hour', kv(25, 2), {}, 'N'],
  ['pcc148', 'Concrete & masonry', 'PCC 1:4:8, 40 mm metal, machine mixing (incl. area allowance 40%, OH & CP 10.615%)', 'Cum', kv(17, 10), { metal: 0.8, sand: 0.4 }, 'LBD'],
  ['pcc136', 'Concrete & masonry', 'PCC M10 (1:3:6), 40 mm metal, hand mixing', 'Cum', kv(18, 10), { metal: 0.8, sand: 0.4 }, 'LBD'],
  ['pcc124', 'Concrete & masonry', 'PCC 1:2:4, 20 mm graded metal, hand mixing', 'Cum', kv(19, 10), { metal: 0.8, sand: 0.4 }, 'LBD'],
  ['ci_spec', 'Fittings (DI)', 'CI / DI specials (fittings) by weight', 'Kg', kv(16, 7), {}, 'N'],
  ['vc_200', 'Manholes & chambers', 'Valve chamber for distribution lines (up to 200 mm valves)', 'Each', kv(19, 7), {}, 'N'],
  ['vc_400', 'Manholes & chambers', 'Sluice valve chamber for 250–400 mm pipelines', 'Each', kv(31, 6), {}, 'N'],
  ['mh_pre', 'Manholes & chambers', 'RCC precast manhole chamber 36"–21" with FRC cover HD-20, CC M-30 bedding', 'Each', kv(33, 6), {}, 'N'],
  ['mh_raise', 'Manholes & chambers', 'Removing & raising RCC precast water-supply manhole chamber', 'Each', kv(32, 6), {}, 'N'],
];
for (const [id, g, n, u, v, min, dims] of civil) add(id, g, n, u, one(v), KD, { min, dims });
add('dummy', 'Pipes – laying', 'Dummy (blanking) arrangement for pipeline', 'Each', [{ s: '100', r: kv(17, 7) }, { s: '150', r: kv(18, 7) }], KD);
add('swg_redo', 'Pipes – laying', 'Uprooting & re-doing SWG sewer line incl. earthwork', 'Rmt', [{ s: '100', r: kv(16, 18) }, { s: '150', r: kv(17, 18) }], KD);
add('hsc_tap', 'House service connections', 'Drilling & tapping CI / DI main, fixing brass screw-down ferrule', 'Each', [{ s: '15', r: kv(23, 3) }, { s: '20', r: kv(24, 3) }], KD);
add('hsc_mdpe', 'House service connections', 'MDPE house service connection (PPC)', 'Each', [{ s: '15 (½")', r: num(cell(k, 30, 8)) }, { s: '20 (¾")', r: num(cell(k, 31, 8)) }], KD);

// ---- Lead chart, conveyance slabs, seigniorage, labour, area allowances ----
const lc = sheet('Lead Chart (2)');
const lead = range(6, 13).map((r) => ({ m: String(cell(lc, r, 1)).trim(), src: String(cell(lc, r, 4)).trim(), km: num(cell(lc, r, 5)), basic: num(cell(lc, r, 9)), sg: num(cell(lc, r, 16)), xl: num(cell(lc, r, 15)) }));
const cv = sheet('Conveyance');
const slab = range(21, 26).map((r) => [num(cell(cv, r, 3)), num(cell(cv, r, 4))]);
const sg = sheet('Seigniorage Rates');
const seig = range(6, 26).map((r) => [cell(sg, r, 1), cell(sg, r, 2), cell(sg, r, 3)]).filter(([n, c, d]) => n && (isNum(c) || isNum(d))).map(([n, c, d]) => ({ n: String(n).trim(), cum: num(c), mt: num(d) }));
seig.push({ n: 'Sand (others) – Schedule III', cum: num(cell(sg, 52, 2)), mt: num(cell(sg, 52, 3)) });
const lr = sheet('Labour Rates'); const labour = []; let cat = '';
const lrRows = XLSX.utils.decode_range(lr['!ref']).e.r + 1;
for (const r of range(3, lrRows)) {
  const a = cell(lr, r, 0), n = cell(lr, r, 1), c = cell(lr, r, 2);
  if (typeof a === 'string' && a.trim() && !isNum(c) && n) cat = String(n).trim().toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
  else if (n && isNum(c)) labour.push({ c: cat, n: String(n).trim(), r: num(c) });
}
const aa = sheet('Area Allowances');
const allow = range(4, 32).map((r) => [String(cell(aa, r, 1)).trim(), cell(aa, r, 2)]).filter(([n, v]) => n && isNum(v)).map(([n, v]) => ({ n: n.replace(/\s+/g, ' ').slice(0, 170), p: Math.round(v * 100) }));

const data = { items, lead, slab, seig, labour, allow, meta: { sor: '2025-26', month: 'July 2025', file: 'Data_2025-26_July2025 (dt.30.08.2025).xls' } };
fs.writeFileSync(OUT, JSON.stringify(data));
console.log(`${items.length} items, ${items.reduce((s, i) => s + i.s.length, 0)} size-wise rates, ${labour.length} labour rates -> ${OUT}`);
