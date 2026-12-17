// Work done estimate (non-editable, from checked e-MBook) and work slip; approval closes the work

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Exportable } from '../../components/common.jsx';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { deviationRows, executed, pendingChecks, CHAINS, contractValue, gaFor, lineLabel, scheduleA } from '../../lib/execution.js';
import { itemDrill, measDrill } from '../../components/Drill.jsx';
import { jump } from '../../components/common.jsx';
import { ITEMS, qty } from '../../lib/estimate.js';
import { dimsOf } from '../../lib/constants.js';
import { inr, rs, today } from '../../lib/format.js';
import { Block, Btn, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function WorkSlip() {
  const { p, updW, S } = useWork();
  const { toast, setDrill } = useStore();
  const [view, setView] = useState('abs');
  if (!p) return <WorkBar title="Work Done & Work Slip" />;
  if (!p.exec || !p.exec.emb || p.exec.emb.step < 3) return <><WorkBar title="Work Done & Work Slip" sub="" /><Block className="note i">The work done estimate is generated from the e-MBook. Issue the e-MBook for this work first.</Block></>;
  const done = executed(p, true);
  const devOk = p.exec.dev && p.exec.dev.step >= CHAINS.dev.length;
  const rows = deviationRows(p).map((r) => { const diffE = (done[r.key] || 0) - r.agreed; return { ...r, exe: done[r.key] || 0, diffE, flagE: r.agreed ? Math.abs(diffE / r.agreed) > 0.1 : (done[r.key] || 0) > 0 }; });
  const value = rows.reduce((s, r) => s + r.exe * r.rate, 0);
  const ga = gaFor(p, value, true);
  const checked = p.exec.meas.filter((m) => m.chk && m.chk.dgm);
  const slip = p.exec.slip;
  const pc = pendingChecks(p);
  const noJust = rows.filter((r) => r.flagE && !(slip.rem[r.key] || '').trim()).length;
  const blocks = slip.step === 0 ? [...(pc.dgm || pc.gm || pc.cgm ? ['Check measurement / test check / super check pending in the e-MBook'] : []), ...(pc.agency ? ['Agency has not accepted all measurements'] : []), ...(noJust ? [noJust + ' item(s) deviate by more than 10% – enter the justification in Remarks'] : [])] : [];
  const edit = slip.step === 0;
  // drill-down behind the KPI cards and rows
  const showView = (v) => { setView(v); setTimeout(() => jump('wsEst'), 30); };
  const saDrill = () => { const sa = scheduleA(p); setDrill({ title: 'Agreement value (Schedule A) – ' + p.id, sub: 'Schedule A items at the accepted tender percentage. Click an item to see the e-MBook entries.', cols: [{ h: 'Item' }, { h: 'Unit' }, { h: 'Qty', n: true }, { h: 'Rate (₹)', n: true }, { h: 'Amount (₹)', n: true }],
    rows: sa.map((r) => ({ c: [lineLabel(r), r.it.u, inr(r.q), inr(r.rate), inr(r.q * r.rate)], open: { fn: () => { const x = rows.find((y) => y.key === r.key); if (x) setDrill(itemDrill(p, x)); } } })), foot: ['Total', '', '', '', inr(contractValue(p))] }); };
  const diffDrill = () => setDrill({ title: 'Excess / (less) against the agreement – ' + p.id, sub: 'Executed (DGM-checked) quantity against the agreement. Click an item to see the e-MBook entries.', cols: [{ h: 'Item' }, { h: 'Agreement', n: true }, { h: 'Executed', n: true }, { h: 'Excess / less', n: true }, { h: 'Amount (₹)', n: true }],
    rows: rows.filter((r) => Math.abs(r.diffE) > 0.005).map((r) => ({ c: [r.label + (r.flagE ? ' (beyond 10%)' : ''), inr(r.agreed), inr(r.exe), (r.diffE > 0 ? '+' : '') + inr(r.diffE) + ' ' + r.u, inr(r.diffE * r.rate)], open: { fn: () => setDrill(itemDrill(p, r)) } })),
    foot: ['Total', '', '', '', inr(value - contractValue(p))] });
  const gaOpen = (r) => (/price adjustment/i.test(r.n) ? { v: 'price' } : r.ls ? { v: 'working' } : null);
  return (
    <>
      <WorkBar title="Work Done & Work Slip" sub="The work done estimate is generated from checked e-MBook entries and cannot be edited. The work slip compares it with the agreement; once approved, the work is closed and no further measurement can be written." />
      <div className="kpis">
        <Btn type="button" className="kpi click k1" onClick={saDrill}><span>Agreement value</span><b>{rs(contractValue(p))}</b><small>Schedule A</small></Btn>
        <Btn type="button" className="kpi click k2" onClick={() => showView('abs')}><span>Work done value</span><b>{rs(value)}</b><small>Checked e-MBook entries</small></Btn>
        <Btn type="button" className="kpi click k3" onClick={() => showView('ga')}><span>With statutory additions</span><b>{rs(value + ga.sum)}</b><small>General Abstract of the work done estimate</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={diffDrill}><span>Excess / (less)</span><b>{rs(value - contractValue(p))}</b><small>vs agreement</small></Btn>
      </div>
      <Section className="card" id="wsEst" style={{ marginBottom: 14 }}>
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0 }}>Work done estimate</H2>
          <div className="seg">{[['abs', 'Abstract'], ['det', 'Detailed'], ['ga', 'General Abstract']].map(([k, t]) => <Btn key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{t}</Btn>)}</div>
        </Block>
        <P className="small">Generated from checked e-MBook measurements (check measurement / test check / super check). Not editable by the Manager.</P>
        {view === 'abs' && <Exportable name="work-done-abstract"><div className="scroll"><Tbl>
          <THead><Tr><Th>Item</Th><Th>Unit</Th><Th className="n">Quantity (checked)</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>{rows.filter((r) => r.exe).map((r) => <Tr key={r.key} className="click" onClick={() => setDrill(itemDrill(p, r))}><Td>{r.label}</Td><Td>{r.u}</Td><Td className="n">{inr(r.exe)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.exe * r.rate)}</Td></Tr>)}
            <Tr className="tot click" onClick={() => setDrill(measDrill(p, 'Work done – checked e-MBook entries', checked))}><Td colSpan={4}>Work done value</Td><Td className="n">{inr(value)}</Td></Tr></TBody>
        </Tbl></div></Exportable>}
        {view === 'det' && <Exportable name="work-done-detailed"><div className="scroll" style={{ maxHeight: 420, overflow: 'auto' }}><Tbl>
          <THead><Tr><Th>Date · ref.</Th><Th>Item</Th><Th>No. × L × B × D</Th><Th className="n">Quantity</Th><Th>Checked</Th></Tr></THead>
          <TBody>{checked.map((m) => { const ds = dimsOf(ITEMS[m.item]); return <Tr key={m.id} className="click" onClick={() => setDrill(measDrill(p, lineLabel(m) + ' – ' + m.ref, [m]))}><Td className="small">{m.date}<br />{m.ref}</Td><Td>{lineLabel(m)}</Td><Td className="small">{m.q != null ? 'Working sheet quantity' : ['N', 'L', 'B', 'D'].filter((x) => ds.includes(x)).map((x) => m[x]).join(' × ')}</Td><Td className="n">{inr(qty(m))}</Td><Td className="small">DGM {m.chk.dgm}</Td></Tr>; })}</TBody>
        </Tbl></div></Exportable>}
        {view === 'ga' && <div className="scroll"><Tbl><TBody>
          <Tr className="tot"><Td>Work done value</Td><Td className="n">{inr(value)}</Td></Tr>
          {ga.rows.map((r) => <Tr key={r.n} className={gaOpen(r) ? 'click' : ''} title={gaOpen(r) ? 'Click to open' : undefined} onClick={() => { const o = gaOpen(r); if (o) { window.location.hash = o.v; } }}><Td>{r.n}</Td><Td className="n">{inr(r.a)}</Td></Tr>)}
          <Tr className="tot"><Td>Work done estimate (with statutory additions)</Td><Td className="n">{inr(value + ga.sum)}</Td></Tr>
        </TBody></Tbl></div>}
      </Section>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)' }}>
        <Section className="card">
          <H2>Work slip – item-wise comparison</H2>
          <P className="small" style={{ marginTop: 0 }}>Compares Schedule A of the agreement / supplemental agreement{devOk ? ' and the approved deviation statement' : ''} with the work done estimate. Items beyond 10% need a justification in Remarks.</P>
          <Exportable name="work-slip"><div className="scroll"><Tbl>
            <THead><Tr><Th>Item</Th><Th className="n">Agreement qty</Th><Th className="n">Deviation statement qty</Th><Th className="n">Executed</Th><Th className="n">Excess / less</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th><Th>Remarks</Th></Tr></THead>
            <TBody>
              {rows.map((r) => (
                <Tr key={r.key} className="click" onClick={(ev) => { if (!ev.target.closest('input,button')) setDrill(itemDrill(p, r)); }}>
                  <Td>{r.label}{r.supp && <> <Tag className="tag warn">Supplemental</Tag></>}</Td><Td className="n">{inr(r.agreed)}</Td><Td className="n">{devOk ? inr(r.total) : '—'}</Td><Td className="n">{inr(r.exe)}</Td>
                  <Td className="n">{r.diffE > 0 ? '+' : ''}{inr(r.diffE)}{r.flagE && <> <Tag className="tag acc">&gt;10%</Tag></>}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.exe * r.rate)}</Td>
                  <Td>{edit ? <Inp type="text" style={{ minWidth: 160 }} placeholder={r.flagE ? 'Required – site conditions, design change…' : ''} value={slip.rem[r.key] || ''} onChange={(e) => { const v = e.target.value; updW((x) => { x.exec.slip.rem[r.key] = v; }); }} /> : <span className="small">{slip.rem[r.key] || '—'}</span>}</Td>
                </Tr>
              ))}
              <Tr className="tot"><Td colSpan={6}>Work done value</Td><Td className="n">{inr(value)}</Td><Td></Td></Tr>
            </TBody>
          </Tbl></div></Exportable>
        </Section>
        <Section>
          <Block className="card"><H2>Approval</H2>
            <Chain name="slip" state={slip} blocks={blocks} onAct={(k, rem) => {
              updW((x) => { applyChain(x.exec.slip, 'slip', k, rem, S.role); if (x.exec.slip.step >= CHAINS.slip.length) { x.exec.closed = true; x.exec.completedOn = x.exec.completedOn || today(); } });
              if (k === 'approve' && slip.step + 1 >= CHAINS.slip.length) toast('Work slip approved – work closed, completion date updated in GIS');
            }} doneText={`Work closed on ${p.exec.completedOn || today()}. e-MBook locked; completion date of pipelines, valves and manholes updated in GIS.`} />
          </Block>
          {p.exec.closed && (
            <Block className="card" style={{ marginTop: 14 }}>
              <H2>Completion certificate</H2>
              <P>Certified that the work <b>{p.name}</b> under {p.agr ? p.agr.no : ''} has been completed on <b>{p.exec.completedOn}</b> to the satisfaction of HMWSSB, for a work done value of <b>{rs(value)}</b>.</P>
              <span className="stamp">✔ Digitally signed – GM (Engg)</span>
            </Block>
          )}
        </Section>
      </div>
    </>
  );
}
