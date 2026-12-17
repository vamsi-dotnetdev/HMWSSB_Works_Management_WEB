// Add item to estimate – dialog laid out like the estimate application (Frontend B), in this site's theme.
// SoR catalogue and Master Data (tender 2.1.1.1, 2.1.1.4, 2.1.1.7):
// ranked keyword search across 3,900+ items, source filter, recently used items, several variants
// at once, several measurement rows per variant (bulk), row descriptions, live quantities, and a
// measured amounts. Items not in the SoR go through an Observed Data request
// (tender 2.1.1.5) that must be approved up to the ENC before the estimate can be submitted.
 
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../../state/store.jsx';
import { Field, Select } from '../../components/common.jsx';
import { dimsOf } from '../../lib/constants.js';
import { ITEMS, hasSizes, sizeOptionLabel, qty, snapOf } from '../../lib/estimate.js';
import { searchItems, tokens, highlight, SOURCE_FILTERS, searchableCount, catalogueCount, registerRequests } from '../../lib/catalogue.js';
import { recalc } from '../../lib/formula.js';
import { inr, rs, uid, now } from '../../lib/format.js';
import { RQ_CHAIN } from '../../lib/constants.js';
import { Block, Btn, H2, H3, Inp, Lbl, Lnk, P, Section } from '../../components/ui/index.jsx';
import { List, ListItem, ListItemButton } from '@mui/material';
 
const DL = { N: 'Quantity', L: 'L (m)', B: 'B (m)', D: 'D (m)' };
const measuredUnit = (unit) => {
  const labels = { cum: 'Cum', m3: 'Cum', 'm³': 'Cum', sqm: 'Sq.m', m2: 'Sq.m', 'm²': 'Sq.m', rmt: 'R.m', rm: 'R.m', m: 'R.m' };
  const key = String(unit).toLowerCase().replace(/[.\s]/g, '');
  return 'Per ' + (labels[key] || unit);
};
const pickerStyles = `
  .estimate-item-picker .aicols>div{min-width:0;overflow-x:hidden}
  .estimate-item-picker .aicode,.estimate-item-picker .aiptop,.estimate-item-picker .aibf,.estimate-item-picker .aidf{overflow-wrap:anywhere}
  .estimate-item-picker .estimate-entry{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,82px),1fr));gap:8px;align-items:end;padding:8px 0;border-top:1px solid var(--line)}
  .estimate-item-picker .estimate-entry .entry-description{grid-column:span 2}
  .estimate-item-picker .estimate-entry output{display:block;font-weight:600;padding:6px 0}
  .estimate-item-picker .estimate-entry input{box-sizing:border-box;width:100%;min-width:0}
  .estimate-item-picker .aidf{flex-wrap:wrap}
  .estimate-item-picker .aidf .btn{white-space:normal}
  @media(max-width:520px){
    .estimate-item-picker .estimate-entry .entry-description{grid-column:1/-1}
    .estimate-item-picker .aidh,.estimate-item-picker .aids,.estimate-item-picker .aidb,.estimate-item-picker .aidf{padding-inline:12px}
    .estimate-item-picker .aiptop{flex-wrap:wrap}
  }
`;
const UNITS = ['Each', 'Rmt', 'Sqm', 'Cum', 'Kg', 'MT', 'Hour', 'Day', 'LS', 'Set', 'Job'];
const odRate = (o) => Math.round(((+o.mat || 0) + (+o.tr || 0) + (+o.hd || 0)) * (1 + (+o.ct || 0) / 100) * 100) / 100;
const variantLabel = (it, v) => (v.s === '—' ? 'Single rate' : (it.cat ? v.s : sizeOptionLabel(v.s)) + (v.a ? ' × ' + v.a : ''));
const isTrench = (it) => dimsOf(it) === 'NLBD' && /excavat|trench/i.test(it.n);
const newRow = (it) => ({ desc: '', dia: '', N: dimsOf(it) === 'N' ? '' : 1, L: '', B: '', D: '' });
function rowQty(it, r) {
  const d = dimsOf(it);
  let q = +r.N || 0;
  if (d.includes('L')) q *= +r.L || 0;
  if (d.includes('B')) q *= +r.B || 0;
  if (d.includes('D')) q *= +r.D || 0;
  return Math.round(q * 100) / 100;
}
 
function Hl({ text, toks }) {
  return <>{highlight(text, toks).map(([x, m], i) => (m ? <mark key={i}>{x}</mark> : <React.Fragment key={i}>{x}</React.Fragment>))}</>;
}
 
// ---------- Observed Data request for an item not in the SoR ----------
function CustomRate({ p, onCreated, onCancel }) {
  const { S, update, toast } = useStore();
  const [f, setF] = useState({ item: '', unit: 'Each', src: '', mat: '', tr: '', hd: '', ct: '3', just: '' });
  const rate = odRate(f);
  const canRaise = S.role === 'Manager';
  const ok = canRaise && f.item.trim() && f.src.trim() && rate > 0 && f.just.trim();
  const raise = () => {
    let n = 20 + S.requests.length; while (S.requests.some((x) => x.id === 'OD/2026-27/0' + n)) n++;
    const r = { id: 'OD/2026-27/0' + n, kind: 'Observed Data', item: f.item.trim(), unit: f.unit, rate, by: S.role, at: now(), step: 1, od: { src: f.src, mat: f.mat, tr: f.tr, hd: f.hd, ct: f.ct }, just: f.just, est: p.id, estName: p.name };
    update((s) => { s.requests.unshift(r); });
    registerRequests([r]);
    onCreated(ITEMS['req:' + r.id]);
    toast(r.id + ' raised – sent to DGM; usable in this estimate, submission waits for ENC approval');
  };
  return (
    <Block className="card" style={{ marginTop: 10, background: 'var(--field)' }}>
      <H3 style={{ marginTop: 0 }}>Item not in the SoR – Observed Data (OD) rate</H3>
      <P className="small" style={{ marginTop: 0 }}>A rate that is not in the SoR, Master Data or an approved OD / quotation cannot be typed into the estimate. It is raised here as an OD request by the Manager (Level 1) and goes through DGM, GM, CGM and Director to the ENC (Level 6) – tender 2.1.1.5. You can measure it now; the estimate can be submitted only after the ENC approves the rate. Quotation rates (3 sealed quotations, raised by the GM) are raised on <Lnk href="#requests">New Data / OD / Quotations</Lnk>.</P>
      {!canRaise && <Block className="note">Only the Manager (Level 1) raises OD requests. You are logged in as {S.role}.</Block>}
      <div className="builder">
        <Field label="Item description" req style={{ gridColumn: 'span 3' }}><Inp type="text" value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} placeholder="e.g. Hot tapping of 300 mm DI main" /></Field>
        <Field label="Unit" req><Select value={f.unit} onChange={(v) => setF({ ...f, unit: v })} options={UNITS} /></Field>
        <Field label="Material source" req style={{ gridColumn: 'span 2' }}><Inp type="text" value={f.src} onChange={(e) => setF({ ...f, src: e.target.value })} placeholder="e.g. Authorised dealer, Balanagar" /></Field>
        <Field label="Material cost (₹)"><Inp type="number" min="0" value={f.mat} onChange={(e) => setF({ ...f, mat: e.target.value })} /></Field>
        <Field label="Transportation (₹)"><Inp type="number" min="0" value={f.tr} onChange={(e) => setF({ ...f, tr: e.target.value })} /></Field>
        <Field label="On-site handling (₹)"><Inp type="number" min="0" value={f.hd} onChange={(e) => setF({ ...f, hd: e.target.value })} /></Field>
        <Field label="Contingencies (%)"><Inp type="number" min="0" value={f.ct} onChange={(e) => setF({ ...f, ct: e.target.value })} /></Field>
        <Field label="Justification" req style={{ gridColumn: 'span 3' }}><Inp type="text" value={f.just} onChange={(e) => setF({ ...f, just: e.target.value })} placeholder="Why the item is needed and why no SoR item fits" /></Field>
      </div>
      <Block className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <span>{'Observed rate = (material + transport + handling) × (1 + contingencies) = '}<b>{rs(rate, 2)}</b>{' per ' + f.unit}</span>
        <span className="row" style={{ gap: 6 }}><Btn className="btn" type="button" onClick={onCancel}>Cancel</Btn><Btn className="btn a" type="button" disabled={!ok} onClick={raise}>Raise OD request &amp; use in this estimate</Btn></span>
      </Block>
    </Block>
  );
}
 
export default function AddItems({ p, upd, est, heading = 'Add items from SoR & Master Data' }) {
  const { S, update, toast } = useStore();
  const [dlg, setDlg] = useState(false);       // the "Add item to estimate" dialog is open
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('');
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const [it, setIt] = useState(null);
  const [pick, setPick] = useState({});       // sub-entry index -> true
  const [blk, setBlk] = useState({});         // sub-entry index -> measurement rows
  const [custom, setCustom] = useState(false);
  const [msg, setMsg] = useState('');
  const box = useRef(null);
  const dref = useRef(null);
  const opener = useRef(null);
  const toks = tokens(q);
  const vt = it ? [] : toks;   // sub-entry labels are highlighted only while searching
  const recent = S.recentItems || [];
  const res = useMemo(() => searchItems(q, { group: grp, limit: 12, recent }), [q, grp, recent.join()]);
  useEffect(() => { setAct(0); }, [q, grp]);
 
  const reset = () => { setQ(''); setOpen(false); setIt(null); setPick({}); setBlk({}); setCustom(false); setMsg(''); };
  // odDirect: the dialog was opened with "Item not in SoR? Raise an OD rate" - it shows only the OD form
  // (no search bar); Cancel on the form then closes the dialog instead of going back to the search
  const odDirect = useRef(false);
  const openDlg = (od) => { opener.current = document.activeElement; reset(); setCustom(!!od); odDirect.current = !!od; setDlg(true); };
  const closeDlg = () => { setDlg(false); reset(); setTimeout(() => opener.current && document.contains(opener.current) && opener.current.focus(), 0); };
  // while the dialog is open the page behind does not scroll; the search box gets the focus
  useEffect(() => {
    if (!dlg) return undefined;
    document.body.style.overflow = 'hidden';
    setTimeout(() => box.current && box.current.focus(), 0);
    return () => { document.body.style.overflow = ''; };
  }, [dlg]);
 
  const choose = (x) => {
    setIt(x); setOpen(false); setQ(x.n.length > 110 ? x.n.slice(0, 110) + '…' : x.n); setMsg(''); setCustom(false);
    const one = x.s.length === 1 ? { 0: true } : {};
    setPick(one);
    setBlk(x.s.length === 1 ? { 0: { rows: [newRow(x)] } } : {});
  };
  const toggle = (i, on) => {
    setPick((pk) => { const n = { ...pk }; if (on) n[i] = true; else delete n[i]; return n; });
    if (on && !blk[i]) setBlk((b) => ({ ...b, [i]: { rows: [newRow(it)] } }));
  };
  const picked = it ? Object.keys(pick).map(Number).sort((a, b) => a - b) : [];
  const setB = (i, v) => setBlk((b) => ({ ...b, [i]: v }));
  const blockQty = (i) => Math.round((blk[i]?.rows || []).reduce((sum, row) => sum + rowQty(it, row), 0) * 100) / 100;
  const nLines = picked.reduce((sum, i) => sum + (blk[i]?.rows || []).filter((row) => rowQty(it, row) > 0).length, 0);

  const add = (close) => {
    if (!it) return;
    const out = [];
    picked.forEach((i) => {
      const v = it.s[i]; const rows = blk[i]?.rows || [];
      const base = { est, grp: 'Items from SoR & Master Data', item: it.id, size: hasSizes(it) ? v.s : '—', ang: v.a || undefined };
      rows.forEach((row) => {
        if (rowQty(it, row) <= 0) return;
        out.push({ ...base, uid: uid(), desc: row.desc.trim() || undefined, N: +row.N || 0, L: +row.L || 0, B: +row.B || 0, D: +row.D || 0, ...(row.dia ? { rule: 'Trench width = ' + row.dia + ' mm dia + 0.60 m' } : {}) });
      });
    });
    if (!out.length) { setMsg('Enter the measurements first – the quantity is zero.'); return; }
    upd((d) => { out.forEach((l) => { l.snap = snapOf(l, d); d.lines.push(l); }); recalc(d); });
    update((s) => { s.recentItems = [it.id, ...(s.recentItems || []).filter((x) => x !== it.id)].slice(0, 8); });
    toast(out.length > 1 ? out.length + ' lines added to ' + est : 'Added to ' + est);
    if (close) closeDlg();
    else { setIt(null); setQ(''); setPick({}); setBlk({}); setMsg(out.length + ' added. Search for the next item.'); setTimeout(() => box.current && box.current.focus(), 0); }
  };
 
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAct((a) => Math.min(a + 1, res.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { if (res[act]) { e.preventDefault(); choose(res[act].it); } }
  };
  // Escape closes the result list first, then the dialog; Ctrl + Enter adds; Tab stays inside the dialog
  const dlgKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (open && q.trim()) setOpen(false); else closeDlg(); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (nLines) add(true); return; }
    if (e.key === 'Tab' && dref.current) {
      const f = [...dref.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,a[href]')].filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  };
  const ds = it ? dimsOf(it) : '';
  const hint = { NLBD: 'Measured quantity = Quantity × L × B × D.', NLB: 'Measured quantity = Quantity × L × B.', NL: 'Measured quantity = Quantity × L.', N: 'Enter the quantity directly.' };
  const multi = it && it.s.length > 1;
 
  return (
    <Section className="card" id="addItems" style={{ marginTop: 14 }}>
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H3 style={{ margin: 0 }}>{heading}</H3>
        <span className="small">{`${catalogueCount().toLocaleString('en-IN')} SoR catalogue entries · ${searchableCount().toLocaleString('en-IN')} items searchable (with materials, labour, hire, pipes & HMWSSB estimate items)`}</span>
      </Block>
      <Block className="row" style={{ marginTop: 10, gap: 8, alignItems: 'center' }}>
        <Btn type="button" className="btn p" data-act="openAdd" onClick={() => openDlg(false)}>+ Add item to estimate</Btn>
        <Btn type="button" className="btn" onClick={() => openDlg(true)}>Item not in SoR? Raise an OD rate</Btn>
        <span className="small"><span>Items are added to</span>{' ' + est + '.'}</span>
      </Block>
 
      {dlg && createPortal(
        <div className="aiov" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDlg(); }}>
          <div className="aidlg estimate-item-picker" role="dialog" aria-modal="true" aria-labelledby="aiT" ref={dref} onKeyDown={dlgKey}>
            <style>{pickerStyles}</style>
            <div className="aidh">
              {custom
                ? <div><H2 id="aiT">Raise an OD rate – item not in the SoR</H2><span className="small">The item is added to {est} once the request is raised</span></div>
                : <div><H2 id="aiT">Add item to estimate</H2><span className="small">{`${searchableCount().toLocaleString('en-IN')} items in the Schedule of Rates`}</span></div>}
              <Btn type="button" className="x" aria-label="Close" onClick={closeDlg}>×</Btn>
            </div>
            {!custom && <div className="aids">
              <div className="aisrch">
                <div className="ac" style={{ position: 'relative' }}>
                  <label className="sr" htmlFor="itemQ">Item name, code or keyword</label>
                  <Inp id="itemQ" ref={box} type="text" role="combobox" aria-expanded={open && !!q.trim()} aria-controls="itemRes" aria-autocomplete="list" autoComplete="off"
                    value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKey}
                    placeholder="Search by name, code or keyword, for example excavation, DI pipe, lowering, PCC" />
                  {open && q.trim() && (
                    <List dense disablePadding id="itemRes" role="listbox" className="ac-list">
                      {res.length ? res.map((x, i) => (
                        <ListItemButton component="li" selected={i === act} key={x.it.id} role="option" aria-selected={i === act} className={i === act ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); choose(x.it); }} onMouseEnter={() => setAct(i)}>
                          <b className="airt"><Hl text={x.it.n.length > 160 ? x.it.n.slice(0, 160) + '…' : x.it.n} toks={toks} /></b>
                          <small><b className="aircode">{x.it.cat ? <Hl text={x.it.code || x.it.id} toks={toks} /> : 'HMWSSB estimate item'}</b> · {x.it.u} · {x.it.s.length > 1 ? x.it.s.length + ' sub-entries' : 'single rate ' + rs(x.it.s[0].r, 2)} · {x.it.tplB ? 'Estimate template (KEY DATA MAIN)' : x.it.g}{x.vmatch.length ? ' · matches: ' + x.vmatch.slice(0, 2).join(', ') : ''}{x.it.pending ? ' · rate awaiting approval' : ''}</small>
                        </ListItemButton>
                      )) : <ListItem aria-disabled="true"><small>No item matches. Try fewer or different words, change the source, or raise an OD rate.</small></ListItem>}
                    </List>
                  )}
                </div>
                <Select id="itemSrc" aria-label="Source" value={grp} onChange={setGrp} options={SOURCE_FILTERS} />
              </div>
              {!it && recent.filter((id) => ITEMS[id]).length > 0 && (
                <div className="airecent recent">
                  <span>Recently used</span>
                  {recent.filter((id) => ITEMS[id]).map((id) => <Btn key={id} type="button" className="rchip" title={ITEMS[id].n} onClick={() => choose(ITEMS[id])}>{ITEMS[id].n.length > 38 ? ITEMS[id].n.slice(0, 38) + '…' : ITEMS[id].n}</Btn>)}
                </div>
              )}
            </div>}
 
            <div className="aidb">
              {custom && (
                <>
                  <Block className="note" style={{ marginTop: 0 }}>Check first that the item is not already in the SoR or an approved OD / quotation. <Btn type="button" className="btn sm" onClick={() => { odDirect.current = false; setCustom(false); setTimeout(() => box.current && box.current.focus(), 0); }}>Search the SoR instead</Btn></Block>
                  <CustomRate p={p} onCreated={(x) => { odDirect.current = false; setCustom(false); choose(x); }} onCancel={() => { if (odDirect.current) closeDlg(); else setCustom(false); }} />
                </>
              )}
              {!it && !custom && (
                <div className="aiempty">
                  <b>Search for an item to begin</b>
                  <span>Type a few letters of the work, such as lowering or sluice. All words must match; best matches come first. Use the arrow keys and Enter to pick a result.</span>
                  <div style={{ marginTop: 12 }}><Btn type="button" className="btn sm" onClick={() => setCustom(true)}>Item not in SoR? Raise an OD rate</Btn></div>
                </div>
              )}
              {it && (
                <div className="aipanel pick">
                  <div className="aiptop">
                    <div>
                      <b>{it.n}</b>
                      <div className="aicode">{it.cat ? it.code : <span>HMWSSB estimate item</span>}{' – '}<span>unit</span>{': ' + it.u + ' · ' + it.src}</div>
                      {it.rv && <div className="tag warn" style={{ marginTop: 4 }}>{it.rv}</div>}
                      {it.pending && <Block className="note" style={{ marginTop: 6 }}>Rate {rs(it.s[0].r, 2)} is awaiting approval ({RQ_CHAIN[(S.requests.find((r) => r.id === it.req) || {}).step || 1]}). The estimate can be submitted only after the ENC approves it.</Block>}
                    </div>
                    <Btn type="button" className="btn sm" onClick={() => { setIt(null); setQ(''); setPick({}); setBlk({}); setTimeout(() => box.current && box.current.focus(), 0); }}>Change item</Btn>
                  </div>
                  <div className={'aicols' + (multi ? '' : ' nosub')}>
                    {multi && (
                      <div>
                        <div className="aisubhead"><span className="small"><b>Sub-entries</b> – tick one or more</span>
                          <span><Btn type="button" className="btn sm" onClick={() => it.s.forEach((_, i) => toggle(i, true))}>Select all</Btn> <Btn type="button" className="btn sm" onClick={() => setPick({})}>Clear</Btn></span></div>
                        <div className="aisubs" role="group" aria-label="Sub-entries">
                          {it.s.map((v, i) => (
                            <label key={i} className={'vrow aisub' + (pick[i] ? ' on' : '')}>
                              <Inp type="checkbox" checked={!!pick[i]} onChange={(e) => toggle(i, e.target.checked)} />
                              <div><b><Hl text={variantLabel(it, v)} toks={vt} /></b><span>{rs(v.r, 2)}</span></div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      {!picked.length && <div className="aiempty" style={{ margin: '8px 0' }}>Tick one or more sub-entries above to enter their measurements.</div>}
                      {picked.map((i) => {
                        const b = blk[i] || { rows: [newRow(it)] };
                        return (
                          <div key={i} className="blk">
                            <div className="aibh">
                              <b>{multi ? variantLabel(it, it.s[i]) : 'Measurements'}</b>
                              <span className="small">{rs(it.s[i].r, 2)} per {it.u}</span>
                            </div>
                            {b.rows.map((r, ri) => {
                              const setR = (key, value) => {
                                const rows = b.rows.map((row, index) => {
                                  if (index !== ri) return row;
                                  const updated = { ...row, [key]: value };
                                  if (key === 'dia' && +value > 0) updated.B = String(Math.round((+value / 1000 + 0.6) * 100) / 100);
                                  return updated;
                                });
                                setB(i, { ...b, rows });
                              };
                              return (
                                <div className="estimate-entry" key={ri}>
                                  <Lbl className="f entry-description">Description
                                    <Inp type="text" aria-label="Row description" value={r.desc} onChange={(event) => setR('desc', event.target.value)} placeholder="e.g. Ch. 0 – 250 m" />
                                  </Lbl>
                                  {isTrench(it) && <Lbl className="f">Dia (mm)
                                    <Inp type="number" min="0" step="any" aria-label="Dia (mm)" value={r.dia} onChange={(event) => setR('dia', event.target.value)} />
                                  </Lbl>}
                                  {['N', ...['L', 'B', 'D'].filter((key) => ds.includes(key))].map((key) =>
                                    <Lbl className="f" key={key}>{DL[key]}
                                      <Inp type="number" min="0" step="any" inputMode="decimal" aria-label={DL[key]}
                                        value={r[key]} onChange={(event) => setR(key, event.target.value)} />
                                    </Lbl>
                                  )}
                                  <div className="small">{measuredUnit(it.u)}<output>{inr(rowQty(it, r))}</output>
                                    {b.rows.length > 1 && <Btn type="button" className="x" aria-label="Remove row" onClick={() => setB(i, { ...b, rows: b.rows.filter((_, index) => index !== ri) })}>×</Btn>}
                                  </div>
                                </div>
                              );
                            })}
                            <div className="aibf">
                              <span className="row" style={{ gap: 6 }}>
                                <Btn type="button" className="btn sm" onClick={() => setB(i, { ...b, rows: [...b.rows, newRow(it)] })}>+ Add row</Btn>
                                <Btn type="button" className="btn sm" title="Add 5 empty rows for bulk entry" onClick={() => setB(i, { ...b, rows: [...b.rows, ...Array.from({ length: 5 }, () => newRow(it))] })}>+ 5 rows</Btn>
                                <Btn type="button" className="btn sm" title="Copy the last row" onClick={() => setB(i, { ...b, rows: [...b.rows, { ...b.rows[b.rows.length - 1], desc: '' }] })}>Copy last row</Btn>
                              </span>
                              <span>{'Subtotal '}<b>{inr(blockQty(i))}</b> {it.u} · {rs(blockQty(i) * it.s[i].r, 2)}</span>
                            </div>
                          </div>
                        );
                      })}
                      {<P className="small"><span>{hint[ds] || ''}</span>{isTrench(it) && <>{' '}<span>Entering a pipe diameter fills the width as diameter + 0.60 m.</span></>}{' '}<span>Add more rows when one sub-entry is measured in several stretches.</span></P>}
                    </div>
                  </div>
                </div>
              )}
            </div>
 
            {!custom && <div className="aidf">
              <span className="small" aria-live="polite">{msg}</span>
              <span className="sp" />
              <Btn type="button" className="btn" onClick={closeDlg}>Cancel</Btn>
              <Btn type="button" className="btn" disabled={!nLines} onClick={() => add(false)}>Add and add another</Btn>
              <Btn type="button" className="btn p" data-act="addLines" disabled={!nLines} onClick={() => add(true)}>{nLines > 1 ? 'Add ' + nLines + ' lines to estimate' : 'Add to estimate'}</Btn>
            </div>}
          </div>
        </div>, document.body
      )}
    </Section>
  );
}
 