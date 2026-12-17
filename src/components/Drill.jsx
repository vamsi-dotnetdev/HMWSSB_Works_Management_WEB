// Drill-down panel: opened by clicking a KPI card, chart bar, total or table row.
// Shows the records behind the number; clicking a record opens it on its own page.

import React, { useEffect } from 'react';
import { useStore } from '../state/store.jsx';
import { downloadCSV } from '../lib/export.js';
import { jump } from './common.jsx';
import { lineLabel, measQty } from '../lib/execution.js';
import { ITEMS, qty as estQty } from '../lib/estimate.js';
import { inr } from '../lib/format.js';
import { Block, Btn, H2, P, TBody, THead, Tbl, Td, Th, Tr } from './ui/index.jsx';
import { Drawer } from '@mui/material';
import { moduleById, moduleFor } from '../lib/modules.js';

export default function Drill() {
  const { S, drill, setDrill, update, toast } = useStore();
  useEffect(() => {
    if (!drill) return undefined;
    const k = (e) => { if (e.key === 'Escape') setDrill(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [drill]);
  if (!drill) return null;
  const { title, sub, cols = [], rows = [], foot, page, html } = drill;

  const open = (o) => {
    if (!o) return;
    setDrill(null);
    if (o.fn) { o.fn(); return; }
    if (o.v) {
      // a row that opens a screen of another module switches to that module first (never a hidden screen)
      const m = moduleFor(S.module, o.v);
      update((s) => { if (o.sel) s.sel = o.sel; if (o.execSel) s.execSel = o.execSel; if (o.filt) s.filt = o.filt; s.module = m; });
      if (m !== S.module) toast('Switched to ' + moduleById(m).name);
      if (window.location.hash === '#' + o.v) window.dispatchEvent(new HashChangeEvent('hashchange'));
      else window.location.hash = o.v;
    }
    if (o.jump) setTimeout(() => jump(o.jump), o.v ? 450 : 60);
  };
  const csv = () => downloadCSV([cols.map((c) => c.h), ...rows.map((r) => r.c.map((x) => (typeof x === 'object' ? '' : x)))], (title || 'drill-down').replace(/\W+/g, '-') + '.csv');

  return (
    // MUI Drawer sliding in from the right; Esc or a click outside closes it
    <Drawer anchor="right" open onClose={() => setDrill(null)} PaperProps={{ className: 'drill', role: 'dialog', 'aria-label': title }}>
        <div className="drill-h">
          <div><H2>{String(title || '').split(' – ').map((x, i) => <React.Fragment key={i}>{i ? ' – ' : ''}<span>{x}</span></React.Fragment>)}</H2>{sub && <P className="small" style={{ margin: '2px 0 0' }}>{sub}</P>}</div>
          <Btn className="btn sm" onClick={() => setDrill(null)} aria-label="Close">✕</Btn>
        </div>
        {html}
        {cols.length > 0 && (rows.length ? (
          <div className="scroll"><Tbl>
            <THead><Tr>{cols.map((c, i) => <Th key={i} className={c.n ? 'n' : ''}>{c.h}</Th>)}{rows.some((r) => r.open) && <Th></Th>}</Tr></THead>
            <TBody>
              {rows.map((r, i) => (
                <Tr key={i} className={r.open ? 'click' : ''} onClick={() => open(r.open)} title={r.open ? 'Click to open' : undefined}>
                  {r.c.map((x, j) => <Td key={j} className={cols[j] && cols[j].n ? 'n' : ''}>{x}</Td>)}
                  {rows.some((q) => q.open) && <Td className="drill-go">{r.open ? '›' : ''}</Td>}
                </Tr>
              ))}
              {foot && <Tr className="tot">{foot.map((x, j) => <Td key={j} className={cols[j] && cols[j].n ? 'n' : ''}>{x}</Td>)}{rows.some((r) => r.open) && <Td></Td>}</Tr>}
            </TBody>
          </Tbl></div>
        ) : <P className="small">No records.</P>)}
        <Block className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
          {cols.length > 0 && rows.length > 0 && <Btn className="btn sm" onClick={csv}>Export Excel (CSV)</Btn>}
          {page && <Btn className="btn sm p" onClick={() => open(page)}>{page.label || 'Open page'}</Btn>}
        </Block>
    </Drawer>
  );
}

// ---- helpers used by the pages to build a drill-down ----
export const PROP_COLS = [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Head' }, { h: 'Stage' }, { h: 'Estimate value', n: true }];
export function proposalRows(list, statusOf, totalOf, amt) {
  return list.map((p) => ({ c: [p.id, p.name, p.head, statusOf(p), amt(totalOf(p))], open: { v: 'workflow', sel: p.id } }));
}

// details of one record as a two-column table
export function details(title, pairs, extra = {}) {
  return { title, cols: [{ h: 'Field' }, { h: 'Value' }], rows: pairs.filter((x) => x).map(([k, v]) => ({ c: [k, v == null || v === '' ? '—' : v] })), ...extra };
}

// e-MBook measurement entries behind a quantity or amount
export const MEAS_COLS = [{ h: 'Date' }, { h: 'Location / ref.' }, { h: 'Item' }, { h: 'Qty', n: true }, { h: 'Unit' }, { h: 'Checked (DGM)' }, { h: 'Bill' }];
export function measRows(p, list) {
  return list.map((m) => ({ c: [m.date, m.ref, lineLabel(m), inr(measQty(m)), ITEMS[m.item] ? ITEMS[m.item].u : '', m.chk && m.chk.dgm ? m.chk.dgm : 'Pending', m.bill || '—'], open: { v: 'embook', execSel: p.id } }));
}
export function measDrill(p, title, list, sub) {
  return { title, sub: sub || 'e-MBook entries behind this figure. Click an entry to open the e-MBook.', cols: MEAS_COLS, rows: measRows(p, list),
    foot: ['Total', '', list.length + ' entr' + (list.length === 1 ? 'y' : 'ies'), inr(list.reduce((s, m) => s + measQty(m), 0)), '', '', ''] };
}

// one Schedule A / supplemental item: agreement vs done vs to-be-done, with the checked e-MBook entries
export function itemDrill(p, r) {
  const list = (p.exec ? p.exec.meas : []).filter((m) => m.key === r.key && m.chk.dgm);
  return measDrill(p, r.label, list, `Agreement ${inr(r.agreed)} · work done ${inr(r.done)} (DGM-checked e-MBook, listed below) · to be done ${inr(r.toDo)} (working estimate) · total ${inr(r.total)} ${r.u}. Rate ₹${inr(r.rate)}.`);
}
export const DEV_COLS = [{ h: 'Item' }, { h: 'Agreement', n: true }, { h: 'Done + to do', n: true }, { h: 'Excess / less', n: true }, { h: '%', n: true }, { h: 'Cost impact (₹)', n: true }];
export function devRowsDrill(p, title, list, setDrill, sub) {
  return { title, sub: sub || 'Click an item to see the e-MBook entries behind it.', cols: DEV_COLS,
    rows: list.map((r) => ({ c: [r.label, inr(r.agreed), inr(r.total), (r.diff > 0 ? '+' : '') + inr(r.diff) + ' ' + r.u, r.pct + '%', inr(r.amt)], open: { fn: () => setDrill(itemDrill(p, r)) } })),
    foot: ['Total', '', '', '', '', inr(list.reduce((s, r) => s + r.amt, 0))] };
}

// detailed-estimate lines behind an abstract item or a mineral
export function linesDrill(p, title, lines, sub, extraCol) {
  const ests = p.ests || ['Detailed estimate 1'];
  const dimTxt = (l) => [l.N, l.L, l.B, l.D].filter((x) => x !== undefined && x !== '' && x !== null).join(' × ');
  return { title, sub: sub || 'Lines of the detailed estimate behind this figure.',
    cols: [{ h: 'Detailed estimate' }, { h: 'Group / stretch' }, { h: 'Item' }, { h: 'No. × L × B × D' }, { h: 'Quantity', n: true }, ...(extraCol ? [{ h: extraCol.h, n: true }] : [])],
    rows: lines.map((l) => ({ c: [l.est || ests[0], l.g || '—', ITEMS[l.item] ? ITEMS[l.item].n + (l.size && l.size !== '—' ? ' – ' + l.size : '') : l.item, l.q != null ? 'Lump quantity' : dimTxt(l), inr(estQty(l)), ...(extraCol ? [extraCol.f(l)] : [])] })) };
}
