// Working estimate: work done (from checked e-MBook) + work to be done = updated estimate

import React, { useState } from 'react';
import { Exportable, jump } from '../../components/common.jsx';
import { useStore } from '../../state/store.jsx';
import { itemDrill } from '../../components/Drill.jsx';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { workingTotals, pendingChecks, materials, CHAINS, paEligible } from '../../lib/execution.js';
import { Field, Select, SizeSelect } from '../../components/common.jsx';
import { ITEMS, itemList, groupsList, hasSizes, genAbs } from '../../lib/estimate.js';
import { inr, rs } from '../../lib/format.js';
import { Block, Btn, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export function checklistWk(p) {
  const pc = pendingChecks(p); const mats = materials(p); const t = workingTotals(p);
  const flagged = t.rows.some((r) => r.flag);
  const devOk = !flagged || (p.exec.dev && p.exec.dev.step >= CHAINS.dev.length);
  return [
    [pc.dgm === 0, 'All e-MBook measurements validated (DGM check)', pc.dgm + ' measurements still to be checked by the DGM'],
    [!mats.some((g) => g.over), 'Material reconciliation complete', 'Material over-consumption flagged in IMS reconciliation'],
    [devOk, flagged ? 'Approved deviation statement attached' : 'No deviation beyond 10%', 'Deviations beyond 10% need an approved deviation statement'],
  ];
}

// Labour / material / machinery breakup of the working estimate (before statutory additions)
function LmmCard({ t, p }) {
  const { setDrill } = useStore();
  const comp = (n, k) => setDrill({ title: n + ' component – item-wise', sub: 'Share of each item taken from its rate analysis. Click an item to see the e-MBook entries.', cols: [{ h: 'Item' }, { h: 'Amount (₹)', n: true }, { h: n + ' (₹)', n: true }, { h: 'Source' }],
    rows: t.rows.filter((r) => r.lmm[k]).map((r) => ({ c: [r.label, inr(r.total * r.rate), inr(r.lmm[k]), r.lmmSrc === 'sample' ? 'sample share' : r.lmmSrc], open: { fn: () => setDrill(itemDrill(p, r)) } })), foot: ['Total', inr(t.total), inr(t.lmm[k]), ''] });
  const parts = [['Labour', t.lmm.L, '#0b3d91', 'L'], ['Material', t.lmm.M, '#1aa1d6', 'M'], ['Machinery', t.lmm.P, '#f2a93b', 'P']];
  const sum = t.lmm.L + t.lmm.M + t.lmm.P || 1;
  return (
    <Block className="card"><H2>Cost breakup</H2>
      <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', background: 'var(--field)', margin: '4px 0 12px' }}>
        {parts.map(([n, v, c]) => <div key={n} title={n} style={{ width: (v / sum) * 100 + '%', background: c }} />)}
      </div>
      <Tbl><TBody>
        {parts.map(([n, v, c, k]) => <Tr key={n} className="click" onClick={() => comp(n, k)}><Td><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: c, marginInlineEnd: 8 }} />{n}</Td><Td className="n">{rs(v)}</Td><Td className="n">{Math.round((v / sum) * 100)}%</Td></Tr>)}
      </TBody></Tbl>
      <P className="small">Shares from the rate analyses of the SoR 2025-26 data workbook (PH Data, Buildings Data); supply items are wholly material. The labour share is used for the G.O.35 wage revision in price adjustment.</P>
    </Block>
  );
}

// Work to be done: add supplemental items from Master Data / OD / quotations (tender 2.3.1.1 (b))
function AddSupplemental({ p, updW }) {
  const [a, setA] = useState({ grp: 'Fittings (DI)', item: 'di_bend', size: '300', ang: '22½°', q: '' });
  const it = ITEMS[a.item];
  const key = a.item + '|' + (hasSizes(it) ? a.size : '—') + '|' + (a.ang || '');
  return (
    <div className="builder" style={{ marginTop: 12 }}>
      <Field label="Add supplemental item – group" style={{ gridColumn: 'span 2' }}><Select value={a.grp} onChange={(g) => { const x = itemList().find((i) => i.g === g); setA({ ...a, grp: g, item: x.id, size: x.s[0].s, ang: x.s[0].a || '' }); }} options={groupsList()} /></Field>
      <Field label="Item (Master Data / OD / Quotation)" style={{ gridColumn: 'span 3' }}><Select value={a.item} onChange={(v) => { const x = ITEMS[v]; setA({ ...a, item: v, size: x.s[0].s, ang: x.s[0].a || '' }); }} options={itemList().filter((i) => i.g === a.grp).map((i) => [i.id, i.n])} /></Field>
      {hasSizes(it) && <Field label={it.sl}><SizeSelect item={a.item} value={a.size} onChange={(v) => { const w = it.s.find((s) => s.s === v && s.a); setA({ ...a, size: v, ang: w ? w.a : '' }); }} /></Field>}
      <Field label={'Quantity to be done (' + it.u + ')'}><Inp type="number" value={a.q} onChange={(e) => setA({ ...a, q: e.target.value })} /></Field>
      <Btn className="btn" disabled={!(+a.q > 0)} onClick={() => { updW((x) => { x.exec.wadd = [...new Set([...(x.exec.wadd || []), key])]; x.exec.tbd[key] = +a.q; }); setA({ ...a, q: '' }); }}>+ Add to work to be done</Btn>
    </div>
  );
}

// General Abstract of the working estimate (tender 2.3.1.1 (c))
function WorkingGA({ p, t, edit, updW }) {
  const ls = (p.exec.wls) || genAbs(p).ls;
  const setLs = (i, k, v) => updW((x) => { x.exec.wls = (x.exec.wls || genAbs(p).ls.map((y) => ({ ...y }))); x.exec.wls[i][k] = k === 'a' ? +v || 0 : v; });
  return (
    <Section className="card" id="wkGA" style={{ marginTop: 14 }}>
      <H2>General Abstract – working estimate</H2>
      <div className="scroll"><Tbl><TBody>
        <Tr className="click" onClick={() => { window.location.hash = 'workslip'; }} title="Opens the work done estimate"><Td>Work done estimate (from checked e-MBook – not editable)</Td><Td className="n">{inr(t.done)}</Td></Tr>
        <Tr className="click" onClick={() => jump('wkDet')}><Td>Work to be done estimate (balance and supplemental items)</Td><Td className="n">{inr(t.toDo)}</Td></Tr>
        <Tr className="tot"><Td>Value of works</Td><Td className="n">{inr(t.total)}</Td></Tr>
        {t.ga.rows.filter((r) => !r.ls).map((r) => <Tr key={r.n} className={/price adjustment/i.test(r.n) ? 'click' : ''} onClick={() => { if (/price adjustment/i.test(r.n)) window.location.hash = 'price'; }}><Td>{r.n}</Td><Td className="n">{inr(r.a)}</Td></Tr>)}
        {ls.map((x, i) => <Tr key={i}><Td>{edit ? <Inp type="text" value={x.n} onChange={(e) => setLs(i, 'n', e.target.value)} style={{ minWidth: 260 }} aria-label="Lump-sum description" /> : x.n} <span className="small">(lump sum)</span></Td>
          <Td className="n">{edit ? <Inp type="number" value={x.a} onChange={(e) => setLs(i, 'a', e.target.value)} style={{ width: 120, textAlign: 'right' }} aria-label="Lump-sum amount" /> : inr(+x.a || 0)}</Td></Tr>)}
        {edit && <Tr><Td colSpan={2}><Btn className="btn sm" onClick={() => updW((x) => { x.exec.wls = [...(x.exec.wls || genAbs(p).ls.map((y) => ({ ...y }))), { n: 'Other lump-sum item', a: 0 }]; })}>+ Add lump-sum entry</Btn></Td></Tr>}
        <Tr className="tot"><Td>Working estimate</Td><Td className="n">{inr(t.total + t.stat)}</Td></Tr>
      </TBody></Tbl></div>
      <P className="small">Statutory additions (GST, labour cess, NAC, third-party inspection, contingencies) are fetched from the master; seigniorage is taken pro-rata from the TS estimate; lump sums (road cutting, TGSPDCL, tree cutting, advertisement / tender publication) are carried from the TS estimate and can be edited; price adjustment is included where the work is eligible.</P>
    </Section>
  );
}

export default function WorkingEstimate() {
  const { p, updW, S } = useWork();
  const { setDrill } = useStore();
  if (!p) return <WorkBar title="Working Estimate" />;
  if (!p.exec || !p.exec.emb || p.exec.emb.step < 3) return <><WorkBar title="Working Estimate" sub="" /><Block className="note i">The working estimate is prepared from e-MBook measurements. Issue the e-MBook for this work first.</Block></>;
  const t = workingTotals(p);
  const wk = p.exec.wk;
  const edit = wk.step === 0 && !p.exec.closed;
  const cl = checklistWk(p);
  // drill-down behind the KPI cards
  const list = (title, rs0, q) => setDrill({ title: title + ' – ' + p.id, sub: 'Click an item to see the agreement, work done and to-be-done break-up with its e-MBook entries.', cols: [{ h: 'Item' }, { h: 'Unit' }, { h: 'Qty', n: true }, { h: 'Rate (₹)', n: true }, { h: 'Amount (₹)', n: true }],
    rows: rs0.map((r) => ({ c: [r.label, r.u, inr(q(r)), inr(r.rate), inr(q(r) * r.rate)], open: { fn: () => setDrill(itemDrill(p, r)) } })), foot: ['Total', '', '', '', inr(rs0.reduce((a, r) => a + q(r) * r.rate, 0))] });
  return (
    <>
      <WorkBar title="Working Estimate" sub="Updated estimate for an ongoing work: work done from checked e-MBook entries plus work still to be done, with statutory additions." />
      <div className="kpis">
        <Btn type="button" className="kpi click k1" onClick={() => list('Agreement (Schedule A)', t.rows.filter((r) => r.agreed), (r) => r.agreed)}><span>Agreement value</span><b>{rs(t.agreement)}</b><small>Schedule A at tender %</small></Btn>
        <Btn type="button" className="kpi click k2" onClick={() => list('Work done (DGM-checked e-MBook)', t.rows.filter((r) => r.done), (r) => r.done)}><span>Work done</span><b>{rs(t.done)}</b><small>From DGM-checked e-MBook</small></Btn>
        <Btn type="button" className="kpi click k3" onClick={() => list('Work to be done', t.rows.filter((r) => +r.toDo), (r) => +r.toDo)}><span>Work to be done</span><b>{rs(t.toDo)}</b><small>Forecast by the Manager</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={() => jump('wkGA')}><span>Working estimate</span><b>{rs(t.total + t.stat)}</b><small>incl. additions, seigniorage, lump sums{paEligible(p).ok ? ' and price adjustment' : ''}</small></Btn>
      </div>
      <Section className="card" id="wkDet">
          <H2>Detailed working estimate</H2>
          <Exportable name="working-estimate"><div className="scroll"><Tbl>
            <THead><Tr><Th>Item</Th><Th>Unit</Th><Th className="n">Agreement</Th><Th className="n">Work done</Th><Th className="n">To be done</Th><Th className="n">Total</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th><Th className="n">Labour (₹)</Th><Th className="n">Material (₹)</Th><Th className="n">Machinery (₹)</Th></Tr></THead>
            <TBody>
              {t.rows.map((r) => (
                <Tr key={r.key} className="click" onClick={(ev) => { if (!ev.target.closest('input,button')) setDrill(itemDrill(p, r)); }} title={'Labour / material / machinery from: ' + (r.lmmSrc === 'sample' ? 'sample share' : r.lmmSrc)}>
                  <Td style={{ minWidth: 260 }}>{r.label}{r.supp && <> <Tag className="tag warn">Supplemental</Tag></>}{r.added && edit && <> <Btn className="x" aria-label="Remove supplemental item" title="Remove this supplemental item" onClick={() => updW((x) => { x.exec.wadd = (x.exec.wadd || []).filter((k) => k !== r.key); delete x.exec.tbd[r.key]; })}>×</Btn></>}{r.flag && <> <Tag className="tag acc">{r.pct > 0 ? '+' : ''}{r.pct}%</Tag></>}</Td><Td>{r.u}</Td>
                  <Td className="n">{inr(r.agreed)}</Td><Td className="n">{inr(r.done)}</Td>
                  <Td className="n">{edit ? <Inp type="number" step="any" style={{ width: 100, textAlign: 'right', minHeight: 32 }} value={r.toDo} onChange={(e) => { const v = e.target.value; updW((x) => { x.exec.tbd[r.key] = v; }); }} /> : inr(r.toDo)}</Td>
                  <Td className="n">{inr(r.total)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.total * r.rate)}</Td>
                  <Td className="n">{inr(r.lmm.L)}</Td><Td className="n">{inr(r.lmm.M)}</Td><Td className="n">{inr(r.lmm.P)}</Td>
                </Tr>
              ))}
              <Tr className="tot"><Td colSpan={7}>Total (work done + to be done)</Td><Td className="n">{inr(t.total)}</Td><Td className="n">{inr(t.lmm.L)}</Td><Td className="n">{inr(t.lmm.M)}</Td><Td className="n">{inr(t.lmm.P)}</Td></Tr>
              <Tr className="tot"><Td colSpan={7}>Working estimate (see General Abstract)</Td><Td className="n">{inr(t.total + t.stat)}</Td><Td colSpan={3}></Td></Tr>
            </TBody>
          </Tbl></div></Exportable>
          {edit && <AddSupplemental p={p} updW={updW} />}
        </Section>
      <WorkingGA p={p} t={t} edit={edit} updW={updW} />
      <div className="grid g3" style={{ marginTop: 14, alignItems: 'start' }}>
          <LmmCard t={t} p={p} />
          <Block className="card"><H2>Checklist</H2>{cl.map((c, i) => <div key={i} className="chk"><Tag className={'tag ' + (c[0] ? 'ok' : 'acc')}>{c[0] ? 'OK' : 'Fix'}</Tag>{c[0] ? c[1] : c[2]}</div>)}</Block>
          <Block className="card"><H2>Approval</H2>
            <Chain name="wk" state={wk} blocks={wk.step === 0 ? cl.filter((c) => !c[0]).map((c) => c[2]) : []} onAct={(k, rem) => updW((x) => applyChain(x.exec.wk, 'wk', k, rem, S.role))} doneText="Working estimate approved; Finance has recorded the budget impact." />
          </Block>
      </div>
    </>
  );
}
