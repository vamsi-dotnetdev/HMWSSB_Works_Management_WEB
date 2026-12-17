// e-MBook: issue (Manager → DGM → GM), measurement recording, checks with strike-offs, abstract
 
import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { Field, Select, SizeSelect, SizeBadge } from '../../components/common.jsx';
import { dimsOf } from '../../lib/constants.js';
import { ITEMS, itemList, groupsList, hasSizes, anglesFor, qty } from '../../lib/estimate.js';
import { scheduleA, executed, keyOf, lineLabel, rateFor, gmPick, cgmPick, pendingChecks, openHazards, CHAINS, materials, contractValue } from '../../lib/execution.js';
import { safetyRequirements, safetyCritical } from '../../lib/safetyReq.js';
import { genAbs } from '../../lib/estimate.js';
import { newExec } from '../../lib/seedExec.js';
import { details, measDrill } from '../../components/Drill.jsx';
import { SteelTab, DrawingsTab } from './EMBookExtra.jsx';
import { inr, now, uid, r2 } from '../../lib/format.js';
import { Block, Btn, H2, H3, Inp, Lbl, NativeSel, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
 
const DL = { N: 'No.', L: 'L (m)', B: 'B (m)', D: 'D (m)' };
 
function Recorder({ p, updW }) {
  const { S, toast } = useStore();
  const sa = scheduleA(p);
  const ex = executed(p);
  const [src, setSrc] = useState('sa');
  const [key, setKey] = useState(sa[0] ? sa[0].key : '');
  const [sup, setSup] = useState({ grp: 'Fittings (DI)', item: 'di_bend', size: '300', ang: '22½°' });
  const [d, setD] = useState({ N: 1, L: 0, B: 0, D: 0, ref: '', offline: false, photos: 0 });
  const blocked = openHazards(p).length > 0 || p.exec.closed;
  const [item, size, ang] = src === 'sa' ? key.split('|') : [sup.item, hasSizes(ITEMS[sup.item]) ? sup.size : '—', sup.ang || ''];
  const it = ITEMS[item]; const ds = dimsOf(it);
  const k = item + '|' + size + '|' + (ang || '');
  const row = sa.find((r) => r.key === k);
  const m = { item, size, ang: ang || undefined, N: +d.N || 0, L: +d.L || 0, B: +d.B || 0, D: +d.D || 0 };
  const q = qty(m);
  const after = r2((ex[k] || 0) + q);
  const extra = row ? after > row.q : true;
  // real-time check against Stores (IMS) issues for this item (tender 2.2.1.6 (3))
  const gp = materials(p).filter((g) => g.key === k);
  const issuedQ = gp.reduce((a, g) => a + g.issued - (g.ret || 0), 0);
  const imsOver = gp.length > 0 && after > issuedQ;
  // safety-critical items need the related SPT safety form (tender 2.2.1.6 (4))
  const crit = safetyCritical(item, m);
  const forms = (p.exec.safety && p.exec.safety.forms) || [];
  const [form, setForm] = useState('');
 
  const save = () => {
    if (q <= 0) { toast('Enter the measurements allowed for this unit'); return; }
    if (crit && !form) { toast('Attach the SPT safety form for this safety-critical item'); return; }
    const geo = [r2(17.39 + Math.random() * 0.03), r2(78.55 + Math.random() * 0.03)];
    updW((x) => { x.exec.meas.push({ id: uid(), key: k, ...m, ref: d.ref || '—', date: now(), geo, by: S.role, photos: d.photos, safetyForm: crit ? form : undefined, imsAlert: imsOver || undefined, accepted: false, chk: { dgm: null, gm: null, cgm: null }, strikes: [], bill: null, month: 'Oct 2026', extra, supp: !row, offline: d.offline }); });
    toast('Measurement recorded with GPS ' + geo.join(', ') + ' and time stamp');
    setD({ ...d, L: 0, ref: '' });
  };
 
  return (
    <Section className="hl">
      <H2>Record measurement</H2>
      <Accordion disableGutters variant="outlined" sx={{ mb: 1.25 }}>
        <AccordionSummary expandIcon={<span aria-hidden="true">▾</span>} className="small"><b>Safety requirements for this work</b>&nbsp;(auto-filled from the SPT safety protocol)</AccordionSummary>
        <AccordionDetails><ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{safetyRequirements(p).map(([w, t], i) => <li key={i}><b>{w}:</b> {t}</li>)}</ul></AccordionDetails>
      </Accordion>
      {openHazards(p).length > 0 && <Block className="note bad">Safety gate: measurements are blocked until the open hazard is resolved – “{openHazards(p)[0].hazard}”. See Safety &amp; SPT.</Block>}
      <Block className="row" style={{ marginBottom: 10 }}>
        <div className="seg" role="group" aria-label="Item source">
          <Btn className={src === 'sa' ? 'on' : ''} onClick={() => setSrc('sa')}>Schedule A item</Btn>
          <Btn className={src === 'sup' ? 'on' : ''} onClick={() => setSrc('sup')}>Supplemental (Master Data / OD / Quotation)</Btn>
        </div>
      </Block>
      <div className="builder">
        {src === 'sa' ? (
          <Field label="Schedule A item" style={{ gridColumn: 'span 4' }}><Select id="mKey" value={key} onChange={setKey} options={sa.map((r) => [r.key, lineLabel(r)])} /></Field>
        ) : (
          <>
            <Field label="Group" style={{ gridColumn: 'span 2' }}><Select value={sup.grp} onChange={(g) => { const x = itemList().find((i) => i.g === g); setSup({ grp: g, item: x.id, size: x.s[0].s, ang: x.s[0].a || '' }); }} options={groupsList()} /></Field>
            <Field label="Item" style={{ gridColumn: 'span 3' }}><Select value={sup.item} onChange={(v) => { const x = ITEMS[v]; setSup({ ...sup, item: v, size: x.s[0].s, ang: x.s[0].a || '' }); }} options={itemList().filter((i) => i.g === sup.grp).map((i) => [i.id, i.n])} /></Field>
            {hasSizes(ITEMS[sup.item]) && <Field label={ITEMS[sup.item].sl} req><SizeSelect item={sup.item} value={sup.size} onChange={(v) => { const a = ITEMS[sup.item].s.find((s) => s.s === v && s.a); setSup({ ...sup, size: v, ang: a ? a.a : '' }); }} /></Field>}
            {anglesFor(ITEMS[sup.item], sup.size).length > 0 && <Field label="Bend angle"><NativeSel className="dd" value={sup.ang} onChange={(e) => setSup({ ...sup, ang: e.target.value })}>{anglesFor(ITEMS[sup.item], sup.size).map((a) => <option key={a}>{a}</option>)}</NativeSel></Field>}
          </>
        )}
        {['N', 'L', 'B', 'D'].map((x) => <Field key={x} label={x === 'N' && ds === 'N' ? 'Quantity (' + it.u + ')' : DL[x]}><Inp type="number" step="any" id={'m' + x} value={ds.includes(x) ? d[x] : ''} disabled={!ds.includes(x)} onChange={(e) => setD({ ...d, [x]: e.target.value })} /></Field>)}
        <Field label="Chainage / location ref." style={{ gridColumn: 'span 2' }}><Inp type="text" id="mRef" value={d.ref} onChange={(e) => setD({ ...d, ref: e.target.value })} placeholder="e.g. Ch. 585 – 640 m" /></Field>
        <Field label="Site photos (pre / during / post)"><Inp type="file" multiple onChange={(e) => setD({ ...d, photos: e.target.files.length })} /></Field>
        <Btn className="btn p" data-act="recordMeas" disabled={blocked} onClick={save}>Record &amp; geo-tag</Btn>
      </div>
      <P className="small" style={{ margin: '8px 0 0' }}>
        Unit <b>{it.u}</b> · rate <b>₹{inr(rateFor(p, k))}</b> {row ? '(Schedule A at accepted tender %)' : '(supplemental – Master Data rate at tender %)'} · this entry <b>{inr(q)}</b> ·
        agreement qty <b>{row ? inr(row.q) : '—'}</b> · recorded so far <b>{inr(ex[k] || 0)}</b> · balance <b>{row ? inr(r2(row.q - (ex[k] || 0))) : '—'}</b>
        {extra && q > 0 && <> · <Tag className="tag warn">{row ? 'Authorised extra quantity' : 'Supplemental item'}</Tag></>}
      </P>
      {imsOver && q > 0 && <Block className="note bad" style={{ marginTop: 8 }}>Stores (IMS) discrepancy: {inr(after)} {it.u} would be recorded against {inr(issuedQ)} {it.u} issued on gate pass {gp.map((g) => g.gp).join(', ')}. The entry is flagged for the Manager's attention.</Block>}
      {crit && (
        <Block className="note" style={{ marginTop: 8 }}>
          <b>Safety-critical item</b> – {crit}. Attach the related SPT safety form:
          <Select className="dd" value={form} onChange={setForm} style={{ marginLeft: 8, maxWidth: 380 }} aria-label="SPT safety form" options={[['', 'Select safety form…'], ...forms.map((f) => [f.id, f.type + ' · ' + f.at])]} />
          {!forms.length && <span className="small"> No safety form filed yet for this work – file one in Safety &amp; SPT.</span>}
        </Block>
      )}
      <label className="small" style={{ display: 'block', marginTop: 8 }}><Inp type="checkbox" checked={d.offline} onChange={(e) => setD({ ...d, offline: e.target.checked })} /> Recorded on working sheet (e-MBook exhausted / emergency work) – to be digitised and approved by the competent authority</label>
    </Section>
  );
}
 
// e-MBook request consistency with the approved estimate (tender 2.2.1.4) and safety requirements (2.2.1.5)
function IssueChecks({ p }) {
  const ts = genAbs(p).part1; const cv = contractValue(p);
  const sa = scheduleA(p); const lines = new Set(p.lines.map((l) => l.item));
  const missing = sa.filter((r) => !lines.has(r.item)).length;
  const checks = [
    [!!(p.asNo && p.tsNo), 'Administrative and Technical Sanction available', 'AS / TS missing – e-MBook cannot be issued'],
    [missing === 0, 'All Schedule A items are in the technically sanctioned estimate', missing + ' Schedule A item(s) not in the TS estimate'],
    [cv <= ts * 1.1, 'Schedule A value within the TS estimate (+10%)', 'Schedule A value exceeds the TS estimate by more than 10% – alert sent to DGM'],
  ];
  return (
    <div style={{ marginBottom: 10 }}>
      {checks.map(([ok, a, b]) => <div key={a} className="chk"><Tag className={'tag ' + (ok ? 'ok' : 'acc')}>{ok ? 'OK' : 'Alert'}</Tag>{ok ? a : b}</div>)}
      <H3 style={{ marginTop: 10 }}>Safety requirements for this work (SPT protocol)</H3>
      <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{safetyRequirements(p).map(([w, t], i) => <li key={i}><b>{w}:</b> {t}</li>)}</ul>
    </div>
  );
}
 
function CorrectRow({ m, onSave, onCancel }) {
  const ds = dimsOf(ITEMS[m.item]);
  const [v, setV] = useState({ N: m.N, L: m.L, B: m.B, D: m.D, why: '' });
  return (
    <Tr><Td colSpan={9} style={{ background: 'var(--field)' }}>
      <Block className="row">
        {['N', 'L', 'B', 'D'].filter((x) => ds.includes(x)).map((x) => <Lbl key={x} className="f" style={{ width: 100 }}>{DL[x]}<Inp type="number" step="any" value={v[x]} onChange={(e) => setV({ ...v, [x]: e.target.value })} /></Lbl>)}
        <Lbl className="f" style={{ flex: 1, minWidth: 200 }}>Reason for correction<Inp type="text" value={v.why} onChange={(e) => setV({ ...v, why: e.target.value })} placeholder="e.g. length re-measured at site" /></Lbl>
        <Btn className="btn g" disabled={!v.why.trim()} onClick={() => onSave(v)}>Save with strike-off</Btn>
        <Btn className="btn" onClick={onCancel}>Cancel</Btn>
      </Block>
    </Td></Tr>
  );
}
 
function Book({ p, updW }) {
  const { S, toast, setDrill } = useStore();
  const [edit, setEdit] = useState(null);
  const pc = pendingChecks(p);
  // drill-down: pending-check lists and the full record of one entry
  const all = p.exec.meas;
  const pend = { agency: ['Agency acceptance pending', all.filter((m) => !m.accepted)], dgm: ['DGM check pending', all.filter((m) => !m.chk.dgm)], gm: ['GM test check pending', all.filter((m) => m.chk.dgm && gmPick(m) && !m.chk.gm)], cgm: ['CGM super check pending', all.filter((m) => m.chk.dgm && cgmPick(m) && !m.chk.cgm)] };
  const pendDrill = (k) => setDrill({ ...measDrill(p, pend[k][0] + ' – ' + p.id, pend[k][1], 'Entries waiting for this check. Use the buttons in the measurement book to act on them.'), rows: measDrill(p, '', pend[k][1]).rows.map((r, i) => ({ ...r, open: { fn: () => entryDrill(pend[k][1][i]) } })) });
  const entryDrill = (m) => setDrill(details('e-MBook entry – ' + lineLabel(m), [['Work', p.id + ' – ' + p.name], ['Date', m.date], ['Location / ref.', m.ref], ['Item', lineLabel(m)],
    ['Measurement', m.q != null ? 'Working sheet quantity' : ['N', 'L', 'B', 'D'].filter((x) => dimsOf(ITEMS[m.item]).includes(x)).map((x) => DL[x] + ' ' + m[x]).join(' × ')], ['Quantity', inr(qty(m)) + ' ' + ITEMS[m.item].u],
    ['Geo-tag', m.geo.join(', ')], ['Photos', m.photos], ['Recorded by', m.by], ['Agency', m.accepted ? 'Accepted' : 'Pending'], ['DGM check', m.chk.dgm || 'Pending'],
    ['GM test check', gmPick(m) ? m.chk.gm || 'Selected – pending' : 'Not selected'], ['CGM super check', cgmPick(m) ? m.chk.cgm || 'Selected – pending' : 'Not selected'], ['Bill', m.bill || 'Not billed'],
    m.safetyForm && ['SPT safety form', m.safetyForm], m.imsAlert && ['Stores (IMS) alert', 'Recorded quantity exceeds quantity issued – flagged to Manager'], m.extra && ['Extra', m.supp ? 'Supplemental item' : 'Extra quantity'],
    ...m.strikes.map((x, i) => ['Correction ' + (i + 1), (m.q != null ? inr(x.old.q) : [x.old.N, x.old.L, x.old.B, x.old.D].filter((y) => y).join(' × ')) + ' struck off by ' + x.by + ' – ' + x.why])]));
  const can = (r) => S.demo || S.role === r;
  const mark = (id, what) => updW((x) => { const m = x.exec.meas.find((y) => y.id === id); if (what === 'accept') m.accepted = true; else m.chk[what] = now(); });
  const correct = (m, v) => {
    updW((x) => {
      const y = x.exec.meas.find((z) => z.id === m.id);
      y.strikes.push({ old: { N: y.N, L: y.L, B: y.B, D: y.D, q: qty(y) }, by: S.role, at: now(), why: v.why });
      ['N', 'L', 'B', 'D'].forEach((k) => { y[k] = +v[k] || 0; });
      if (!y.chk.dgm) y.chk.dgm = now();
    });
    setEdit(null); toast('Corrected – original entry kept as strike-off with digital signature');
  };
  const ms = [...p.exec.meas].reverse();
  return (
    <Section style={{ marginTop: 14 }}>
      <Block className="row" style={{ justifyContent: 'space-between' }}>
        <H2>Measurement book</H2>
        <Block className="row small" style={{ gap: 6 }}>
          <Tag className={'tag drillable ' + (pc.agency ? 'warn' : 'ok')} onClick={() => pendDrill('agency')} title="Click to see these entries">Agency acceptance pending {pc.agency}</Tag>
          <Tag className={'tag drillable ' + (pc.dgm ? 'warn' : 'ok')} onClick={() => pendDrill('dgm')} title="Click to see these entries">DGM check pending {pc.dgm}</Tag>
          <Tag className={'tag drillable ' + (pc.gm ? 'warn' : 'ok')} onClick={() => pendDrill('gm')} title="Click to see these entries">GM test check pending {pc.gm}</Tag>
          <Tag className={'tag drillable ' + (pc.cgm ? 'warn' : 'ok')} onClick={() => pendDrill('cgm')} title="Click to see these entries">CGM super check pending {pc.cgm}</Tag>
        </Block>
      </Block>
      <P className="small" style={{ marginTop: 0 }}>DGM checks 100% of entries. The system picks random entries for GM test checks and CGM super checks. A correction keeps the original entry struck off, with version history and digital signature.</P>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>Date · ref.</Th><Th>Item</Th><Th>No. × L × B × D</Th><Th className="n">Qty</Th><Th>Geo-tag</Th><Th>Agency</Th><Th>DGM</Th><Th>GM / CGM</Th><Th>Bill</Th></Tr></THead>
        <TBody>
          {ms.slice(0, 60).map((m) => (
            <React.Fragment key={m.id}>
              <Tr className="click" onClick={(ev) => { if (!ev.target.closest('button,input')) entryDrill(m); }}>
                <Td className="small">{m.date}<br />{m.ref}{m.offline && <><br /><Tag className={'tag ' + (m.offlineOk ? 'ok' : 'warn')}>{m.offlineOk ? 'Working sheet – digitised' : 'Working sheet – awaiting approval'}</Tag>{!m.offlineOk && <> <Btn className="btn sm" disabled={!can('DGM')} onClick={() => updW((x) => { x.exec.meas.find((y) => y.id === m.id).offlineOk = now(); })}>Approve digitised entry</Btn></>}</>}</Td>
                <Td>{ITEMS[m.item].n} <SizeBadge it={ITEMS[m.item]} l={m} />{m.extra && <> <Tag className="tag warn">{m.supp ? 'Supplemental' : 'Extra qty'}</Tag></>}</Td>
                <Td className="small">
                  {m.strikes.map((s, i) => <div key={i} style={{ textDecoration: 'line-through', color: 'var(--acc)' }}>{m.q != null ? inr(s.old.q) : [s.old.N, s.old.L, s.old.B, s.old.D].filter((x) => x).join(' × ')} <span style={{ textDecoration: 'none' }}>({s.by}, {s.why})</span></div>)}
                  {m.q != null ? 'Working sheet quantity' : ['N', 'L', 'B', 'D'].filter((x) => dimsOf(ITEMS[m.item]).includes(x)).map((x) => m[x]).join(' × ')}
                </Td>
                <Td className="n">{inr(qty(m))}</Td>
                <Td className="small">{m.geo.join(', ')}<br />{m.photos} photos</Td>
                <Td>{m.accepted ? <Tag className="tag ok">Accepted</Tag> : <Btn className="btn sm" disabled={!can('Agency')} onClick={() => mark(m.id, 'accept')}>Accept</Btn>}</Td>
                <Td>{m.chk.dgm ? <Tag className="tag ok">Checked</Tag> : <span className="row" style={{ gap: 4 }}><Btn className="btn sm g" data-act="dgmCheck" disabled={!can('DGM') || (m.offline && !m.offlineOk)} onClick={() => mark(m.id, 'dgm')}>Check</Btn>{m.q == null && <Btn className="btn sm" disabled={!can('DGM')} onClick={() => setEdit(m.id)}>Correct</Btn>}</span>}</Td>
                <Td>
                  {gmPick(m) ? (m.chk.gm ? <Tag className="tag ok">GM ✔</Tag> : <Btn className="btn sm" disabled={!m.chk.dgm || !can('GM')} onClick={() => mark(m.id, 'gm')}>GM test check</Btn>) : null}
                  {cgmPick(m) ? (m.chk.cgm ? <> <Tag className="tag ok">CGM ✔</Tag></> : <> <Btn className="btn sm" disabled={!m.chk.dgm || !can('CGM')} onClick={() => mark(m.id, 'cgm')}>CGM super check</Btn></>) : null}
                  {!gmPick(m) && !cgmPick(m) && <span className="small">Not selected</span>}
                </Td>
                <Td>{m.bill ? <Tag className="tag">{m.bill}</Tag> : <span className="small">—</span>}</Td>
              </Tr>
              {edit === m.id && <CorrectRow m={m} onSave={(v) => correct(m, v)} onCancel={() => setEdit(null)} />}
            </React.Fragment>
          ))}
        </TBody>
      </Tbl></div>
      {ms.length > 60 && <P className="small">Showing the latest 60 of {ms.length} entries.</P>}
    </Section>
  );
}
 
function Abstract({ p }) {
  const { setDrill } = useStore();
  const show = (k, label) => setDrill(measDrill(p, label + ' – e-MBook entries', p.exec.meas.filter((m) => m.key === k)));
  const sa = scheduleA(p); const ex = executed(p); const chk = executed(p, true);
  const supp = Object.keys(ex).filter((k) => !sa.some((r) => r.key === k));
  return (
    <Section style={{ marginTop: 14 }}>
      <H2>Abstract of e-MBook – agreement vs executed</H2>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>Item</Th><Th>Unit</Th><Th className="n">Agreement qty</Th><Th className="n">Recorded</Th><Th className="n">DGM-checked</Th><Th className="n">Balance</Th><Th className="n">Rate (₹)</Th><Th className="n">Value recorded (₹)</Th></Tr></THead>
        <TBody>
          {sa.map((r) => { const rec = ex[r.key] || 0; const over = rec > r.q; return (
            <Tr key={r.key} className="click" onClick={() => show(r.key, lineLabel(r))}><Td>{lineLabel(r)}{over && <> <Tag className="tag warn">Authorised extra {inr(rec - r.q)}</Tag></>}</Td><Td>{r.it.u}</Td><Td className="n">{inr(r.q)}</Td><Td className="n">{inr(rec)}</Td><Td className="n">{inr(chk[r.key] || 0)}</Td><Td className="n">{inr(r2(r.q - rec))}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(rec * r.rate)}</Td></Tr>); })}
          {supp.map((k) => { const [item, size, ang] = k.split('|'); return <Tr key={k} className="click" onClick={() => show(k, lineLabel({ item, size, ang: ang || undefined }))}><Td>{lineLabel({ item, size, ang: ang || undefined })} <Tag className="tag warn">Supplemental</Tag></Td><Td>{ITEMS[item].u}</Td><Td className="n">—</Td><Td className="n">{inr(ex[k])}</Td><Td className="n">{inr(chk[k] || 0)}</Td><Td className="n">—</Td><Td className="n">{inr(rateFor(p, k))}</Td><Td className="n">{inr(ex[k] * rateFor(p, k))}</Td></Tr>; })}
        </TBody>
      </Tbl></div>
    </Section>
  );
}
 
export default function EMBook() {
  const { p, updW, S } = useWork();
  const { toast } = useStore();
  const [tab, setTab] = useState('rec');
  if (!p) return <WorkBar title="e-MBook & Measurements" />;
  const e = p.exec;
  const issued = e && e.emb && e.emb.step >= 3;
  return (
    <>
      <WorkBar title="e-MBook & Measurements" sub="Digital measurement book linked to Schedule A, with geo-tagged entries, agency acceptance, check measurement, test checks and super checks." />
      {!e || !e.emb ? (
        <Block className="card"><H2>Request e-MBook</H2>
          <P>The agreement is concluded (AS {p.asNo || '—'}, TS {p.tsNo || '—'}). The Manager requests an e-MBook; the DGM verifies it against AS / TS and Schedule A and the GM authorises issue.</P>
          <Btn className="btn p" data-act="reqEmb" onClick={() => updW((x) => { x.exec = x.exec || newExec(x); x.exec.emb = { id: '', step: 1, hist: [{ s: 0, by: S.role, act: 'Submitted', at: now(), rem: 'e-MBook requested' }] }; x.exec.start = x.exec.start || new Date().toISOString().slice(0, 10); })}>Request e-MBook</Btn>
        </Block>
      ) : !issued ? (
        <div className="grid g2">
          <Block className="card"><H2>e-MBook issue</H2>
            <Chain name="emb" state={e.emb} blocks={!p.asNo || !p.tsNo ? ['Work has no Administrative / Technical Sanction – e-MBook cannot be issued'] : []}
              onAct={(kind, rem) => { updW((x) => { applyChain(x.exec.emb, 'emb', kind, rem, S.role); if (x.exec.emb.step >= CHAINS.emb.length) x.exec.emb.id = 'EMB/' + x.id + '/01'; }); if (e.emb.step + 1 >= 3 && kind === 'approve') toast('e-MBook issued: EMB/' + p.id + '/01'); }} />
          </Block>
          <Block className="card"><H2>What the e-MBook is linked to</H2>
            <IssueChecks p={p} />
            <Tbl><TBody><Tr><Td>Proposal ID</Td><Td>{p.id}</Td></Tr><Tr><Td>AS / TS</Td><Td>{p.asNo} · {p.tsNo}</Td></Tr><Tr><Td>Schedule A</Td><Td>{scheduleA(p).length} items at accepted tender % ({e.pct}%)</Td></Tr><Tr><Td>Supplemental items</Td><Td>Master Data, approved OD and quotation rates</Td></Tr><Tr><Td>Safety requirements</Td><Td>Taken from the SPT safety protocol for this work</Td></Tr></TBody></Tbl>
          </Block>
        </div>
      ) : (
        <>
          <div className="tabs">{[['rec', 'Record measurement'], ['book', 'Measurement book & checks'], ['steel', 'Steel'], ['draw', 'Drawings & GIS'], ['abs', 'Abstract']].map(([k, t]) => <Btn key={k} className={tab === k ? 'on' : ''} data-act={'embTab-' + k} onClick={() => setTab(k)}>{t}</Btn>)}</div>
          {tab === 'rec' && <><Recorder key={p.id} p={p} updW={updW} /><Book key={'b' + p.id} p={p} updW={updW} /></>}
          {tab === 'book' && <Book key={'b' + p.id} p={p} updW={updW} />}
          {tab === 'steel' && <SteelTab p={p} updW={updW} />}
          {tab === 'draw' && <DrawingsTab p={p} updW={updW} />}
          {tab === 'abs' && <Abstract p={p} />}
          {e.closed && <Block className="note ok">Work slip approved – this e-MBook is closed and no further measurements can be written.</Block>}
        </>
      )}
    </>
  );
}
 