// Searchable master-data tables (tender 2.1.1.1 / 2.1.1.4): every table of the master workbook –
// SoR catalogue, material, labour (with zone-wise wages of SoR 2026-27), machinery hire, seigniorage,
// area allowances, restricted-excavation extras, lead / transportation charges, pipes and specials,
// parameters and SoR editions. Filter, page through and export each table.

import React, { useMemo, useState } from 'react';
import { MASTER } from '../../lib/catalogue.js';
import { downloadCSV } from '../../lib/export.js';
import { inr } from '../../lib/format.js';
import { Block, Btn, H2, H3, Inp, Lbl, P, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const PAGE = 100;
const flat = (o) => {
  const r = {};
  Object.keys(o).forEach((k) => {
    const x = o[k];
    if (x && typeof x === 'object' && !Array.isArray(x)) Object.keys(x).forEach((j) => { r[k + ' ' + j] = x[j] && typeof x[j] === 'object' ? Object.entries(x[j]).map(([a, b]) => a + ': ' + b).join(', ') : x[j]; });
    else if (Array.isArray(x)) r[k] = x.length + (k === 's' ? ' variants' : ' entries');
    else r[k] = x;
  });
  return r;
};
const SHEET = { 'public health engineering rates': 'Public health', 'Roads & Bridge Items': 'Roads & bridges', 'SoR Building materials': 'Building', 'Building PB Items': 'Plumbing & building', 'Electrical Items Rates': 'Electrical' };

function tables() {
  const M = MASTER;
  const cat = M.items.map((x) => ({ code: x.c, item: x.n, unit: x.u, source: SHEET[x.sh] || x.sh, 'SoR year': x.y, rate: x.r != null ? x.r : '', variants: x.s ? x.s.length : '', 'variant rates': x.s ? x.s.slice(0, 3).map((v) => v[0] + ': ' + v[1]).join(' | ') + (x.s.length > 3 ? ' | … (' + x.s.length + ' in all)' : '') : '', note: x.rv || '' }));
  return [
    ['SoR catalogue (all sources)', cat],
    ...Object.entries(SHEET).map(([k, v]) => ['SoR – ' + v, cat.filter((x) => x.source === v)]),
    ['Material rates', M.materials.map((m) => ({ sl: m.sl, material: m.material, unit: m.unit, 'rate 2025-26': m.rates['2025-26'] }))],
    ['Labour rates', M.labour.map((m) => ({ sl: m.sl, category: m.category, group: m.group, 'rate 2025-26 (per day)': m.rates['2025-26'] }))],
    ['Wages across SoR editions & wage zones', M.labourZones.map((m) => ({ category: m.category, '2024-25': m.rates['2024-25'], '2025-26': m.rates['2025-26'], '2026-27 Zone I (Corporations)': m.rates['2026-27'].I, '2026-27 Zone II (Municipalities)': m.rates['2026-27'].II, '2026-27 Zone III (Rural)': m.rates['2026-27'].III }))],
    ['Wage zones', M.wageZones],
    ['Machinery hire charges', M.hire],
    ['Seigniorage rates (G.O.Ms.No.14)', M.seigniorage.rates],
    ['Area allowances', M.areaAllowances],
    ['Restricted-excavation extras', M.restrictedExcavationExtras],
    ['Transportation – head load', M.lead.headLoad],
    ['Transportation – machinery per km', M.lead.machinePerKm],
    ['Transportation – loading & unloading', M.lead.loadingUnloading || []],
    ['DI pipes K7 (4 m)', M.diPipesK7_4m],
    ['DI specials & tees', M.diSpecialsTees],
    ['RCC pipes (NP2 / NP3 / NP4)', M.rccPipes],
    ['Parameters (OH & CP, GST, cess, rounding …)', M.parameters.map(flat)],
    ['SoR editions', M.editions.map(flat)],
    ['HMWSSB zones', M.hmwssbZones.map((z) => ({ id: z.id, name: z.name, 'sub-zones': (z.subZones || []).join(', ') }))],
  ];
}

export function MasterTables() {
  const T = useMemo(tables, []);
  const [t, setT] = useState(0);
  const [f, setF] = useState('');
  const [pg, setPg] = useState(0);
  const rows = T[t][1];
  const cols = [];
  rows.slice(0, 80).forEach((r) => Object.keys(r).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
  const toks = f.toLowerCase().split(/\s+/).filter(Boolean);
  const m = toks.length ? rows.filter((r) => { const h = Object.values(r).join(' ').toLowerCase(); return toks.every((x) => h.includes(x)); }) : rows;
  const pages = Math.max(1, Math.ceil(m.length / PAGE));
  const p = Math.min(pg, pages - 1);
  const num = (c) => rows.some((r) => typeof r[c] === 'number');
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(220px,0.9fr) minmax(0,3fr)', alignItems: 'start' }}>
      <Block className="card" style={{ padding: 8 }}>
        <H3 style={{ margin: '4px 8px 8px' }}>Tables</H3>
        {T.map(([n, r], i) => (
          <Btn key={n} className={'btn sm' + (i === t ? ' p' : '')} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', marginBottom: 4, textAlign: 'left' }} onClick={() => { setT(i); setF(''); setPg(0); }}>
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={n}>{n}</span><span style={{ marginLeft: 8 }}>{r.length.toLocaleString('en-IN')}</span>
          </Btn>
        ))}
        <P className="small" style={{ margin: 8 }}>From the master workbook “{MASTER.meta.basis}”. Cleaning on import: {Object.entries(MASTER.meta.cleaning || {}).map(([k, v]) => v + ' ' + k).join('; ') || 'none'}.</P>
      </Block>
      <Block className="card">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
          <H2 style={{ margin: 0 }}>{T[t][0]}</H2>
          <Block className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
            <Lbl className="f" style={{ minWidth: 240 }}>Filter rows (all words)<Inp type="search" value={f} onChange={(e) => { setF(e.target.value); setPg(0); }} placeholder="e.g. cement, mason, 300 mm" /></Lbl>
            <Btn className="btn sm" onClick={() => downloadCSV([cols, ...m.map((r) => cols.map((c) => (r[c] == null ? '' : r[c])))], T[t][0].replace(/\W+/g, '-') + '.csv')}>Export Excel (CSV)</Btn>
          </Block>
        </Block>
        <P className="small">Showing {m.length ? p * PAGE + 1 : 0}–{Math.min(m.length, (p + 1) * PAGE)} of {m.length.toLocaleString('en-IN')} rows{toks.length ? ' (filtered from ' + rows.length.toLocaleString('en-IN') + ')' : ''}.</P>
        <div className="scroll" style={{ maxHeight: '62vh', overflow: 'auto' }}><Tbl>
          <THead><Tr>{cols.map((c) => <Th key={c} className={num(c) ? 'n' : ''}>{c}</Th>)}</Tr></THead>
          <TBody>{m.slice(p * PAGE, (p + 1) * PAGE).map((r, i) => <Tr key={i}>{cols.map((c) => <Td key={c} className={typeof r[c] === 'number' ? 'n' : ''} style={c === 'variant rates' || c === 'item' ? { minWidth: 220 } : undefined}>{r[c] == null ? '' : typeof r[c] === 'number' ? (Number.isInteger(r[c]) && !/rate|total|hire|fuel|crew|basic|pct|NP|per/i.test(c) ? String(r[c]) : inr(r[c])) : typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c])}</Td>)}</Tr>)}
            {!m.length && <Tr><Td colSpan={cols.length || 1}>No rows match.</Td></Tr>}</TBody>
        </Tbl></div>
        {pages > 1 && <Block className="row" style={{ justifyContent: 'flex-end', gap: 6, marginTop: 8 }}><Btn className="btn sm" disabled={p === 0} onClick={() => setPg(p - 1)}>← Previous</Btn><span className="small">Page {p + 1} of {pages}</span><Btn className="btn sm" disabled={p >= pages - 1} onClick={() => setPg(p + 1)}>Next →</Btn></Block>}
      </Block>
    </div>
  );
}
