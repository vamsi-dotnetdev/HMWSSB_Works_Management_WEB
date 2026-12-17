// Bills & payments: bill from checked e-MBook entries, CC checklist, deductions, approval, payment, securities

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { billCalc, billBlocks, unbilledChecked, CHAINS, qcState, openHazards, hasForm, contractValue } from '../../lib/execution.js';
import { newExec } from '../../lib/seedExec.js';
import { details, measDrill } from '../../components/Drill.jsx';
import { inr, rs, today, addYears } from './billUtil.js';
import { Block, Btn, H2, H3, Inp, Lbl, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

function BillView({ p, b }) {
  const { setDrill } = useStore();
  const c = billCalc(p, b.ids, b.final);
  const ms = p.exec.meas.filter((m) => b.ids.includes(m.id));
  return (
    <>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>Item</Th><Th className="n">Qty</Th><Th>Unit</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
        <TBody>
          {c.rows.map((r) => <Tr key={r.key} className="click" onClick={() => setDrill(measDrill(p, r.label + ' – ' + b.no, ms.filter((m) => m.key === r.key)))}><Td>{r.label}</Td><Td className="n">{inr(r.q)}</Td><Td>{r.u}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.amt)}</Td></Tr>)}
          <Tr className="tot click" onClick={() => setDrill(measDrill(p, 'Measurements in the bill – ' + b.no, ms))}><Td colSpan={4}>Value of work done (Schedule A rates)</Td><Td className="n">{inr(c.value)}</Td></Tr>
          <Tr><Td colSpan={4}>Add GST @ 18% (reimbursable)</Td><Td className="n">{inr(c.gst)}</Td></Tr>
          <Tr className="tot"><Td colSpan={4}>Gross bill amount</Td><Td className="n">{inr(c.gross)}</Td></Tr>
          {c.ded.map((d) => <Tr key={d.k}><Td colSpan={4}>Less: {d.n}{d.p ? ` @ ${d.p}%` : ''}</Td><Td className="n">−{inr(d.a)}</Td></Tr>)}
          <Tr className="tot"><Td colSpan={4}>Net amount payable to the agency</Td><Td className="n">{inr(c.net)}</Td></Tr>
        </TBody>
      </Tbl></div>
    </>
  );
}

export default function Bills() {
  const { p, updW, S } = useWork();
  const { toast, setModal, setDrill } = useStore();
  const [sel, setSel] = useState(null);
  const [final, setFinal] = useState(false);
  const [cc, setCc] = useState(false);
  if (!p) return <WorkBar title="Bills & Payments" />;
  const e = p.exec || newExec(p);
  const bills = e.bills;
  const cur = bills.find((b) => b.no === sel) || bills[bills.length - 1];
  const blocks = billBlocks(p, final);
  const pending = unbilledChecked(p);
  const nextNo = final ? 'Final bill' : 'Part bill ' + (bills.filter((b) => !b.final).length + 1);
  const hasFinal = bills.some((b) => b.final);
  const paid = bills.filter((b) => b.step >= 6).reduce((s, b) => s + billCalc(p, b.ids, b.final).net, 0);
  const bgDays = e.bgValidTill ? Math.round((new Date(e.bgValidTill) - new Date()) / 864e5) : null;

  // drill-down behind the KPI cards
  const who = (b) => (b.step >= CHAINS.bill.length ? 'Paid ' + (b.paidOn || '') : 'With ' + CHAINS.bill[b.step][0]);
  const billList = (title, list) => setDrill({ title: title + ' – ' + p.id, sub: 'Click a bill to open it.', cols: [{ h: 'Bill' }, { h: 'Status' }, { h: 'Entries', n: true }, { h: 'Gross (₹)', n: true }, { h: 'Net (₹)', n: true }],
    rows: list.map((b) => { const c = billCalc(p, b.ids, b.final); return { c: [b.no, who(b), b.ids.length, inr(c.gross), inr(c.net)], open: { fn: () => { setDrill(null); setSel(b.no); setTimeout(() => document.getElementById('blBill')?.scrollIntoView({ behavior: 'smooth' }), 50); } } }; }),
    foot: ['Total', '', '', inr(list.reduce((s, b) => s + billCalc(p, b.ids, b.final).gross, 0)), inr(list.reduce((s, b) => s + billCalc(p, b.ids, b.final).net, 0))] });
  const prepare = () => {
    const ids = pending.map((m) => m.id);
    updW((x) => {
      x.exec.bills.push({ no: nextNo, final, ids, step: 1, hist: [{ s: 0, by: S.role, act: 'Submitted', at: new Date().toISOString().slice(0, 16).replace('T', ' '), rem: 'Abstract generated from e-MBook; CC forms attached' }] });
      x.exec.meas.forEach((m) => { if (ids.includes(m.id)) m.bill = nextNo; });
    });
    setSel(nextNo); setCc(false); toast(nextNo + ' prepared and sent to the agency');
  };
  const act = (kind, rem) => {
    updW((x) => {
      const b = x.exec.bills.find((y) => y.no === cur.no);
      applyChain(b, 'bill', kind, rem, S.role);
      if (b.step >= CHAINS.bill.length) { b.paidOn = today(); x.exec.safety.penalties.forEach((pn) => { pn.recovered = true; }); }
    });
    toast(kind === 'return' ? 'Bill returned' : 'Bill moved to the next level');
  };

  return (
    <>
      <WorkBar title="Bills & Payments" sub="Part and final bills are generated from DGM-checked e-MBook entries. Payment is released only when QC approvals and safety checklists are in place." />
      <div className="kpis">
        <Btn type="button" className="kpi click k1" onClick={() => billList('Bills', bills)}><span>Bills</span><b>{bills.length}</b><small>{bills.filter((b) => b.step < 6).length} in approval</small></Btn>
        <Btn type="button" className="kpi click k2" onClick={() => billList('Bills paid', bills.filter((b) => b.step >= 6))}><span>Paid to agency (net)</span><b>{rs(paid)}</b><small>of contract {rs(contractValue(p))}</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={() => setDrill({ ...measDrill(p, 'Checked, not yet billed – ' + p.id, pending, 'DGM-checked entries that will go into the next bill.'), page: { jump: 'blPrep', label: 'Go to Prepare a bill' } })}><span>Checked, not yet billed</span><b>{pending.length}</b><small>measurement entries</small></Btn>
        <Btn type="button" className="kpi click k6" onClick={() => setDrill(details('Bank guarantee – ' + p.id, [['Agency', e.agency], ['Valid till', e.bgValidTill], ['Days left', bgDays == null ? '' : bgDays < 0 ? 'Expired' : bgDays], ['Alert', bgDays != null && bgDays <= 30 ? 'Validity alert sent to GM' : 'None'], ['FSD', e.fsdReleased ? 'Released ' + e.fsdReleased : 'Held till completion'], ['EMD', e.completedOn ? 'Release after ' + addYears(e.completedOn, 2) : 'Released 2 years after completion']], { page: { jump: 'blSec', label: 'Go to Securities' } }))}><span>Bank guarantee</span><b>{bgDays == null ? '—' : bgDays < 0 ? 'Expired' : bgDays + ' days'}</b><small>{bgDays != null && bgDays <= 30 ? 'Validity alert sent to GM' : e.bgValidTill ? 'Valid till ' + e.bgValidTill : 'Not recorded'}</small></Btn>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
        <Section>
          <Block className="card" id="blBill">
            <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <H2 style={{ margin: 0, padding: 0, border: 0 }}>Bill</H2>
              <Block className="row" style={{ gap: 6 }}>{bills.map((b) => <Btn key={b.no} className={'btn sm' + (cur && cur.no === b.no ? ' p' : '')} onClick={() => setSel(b.no)}>{b.no} {b.step >= 6 ? '· paid' : ''}</Btn>)}</Block>
            </Block>
            {cur ? <div style={{ marginTop: 12 }}><BillView p={p} b={cur} /><Btn className="btn sm" data-act="ccForm" style={{ marginTop: 10 }} onClick={() => setModal({ kind: 'cc', pid: p.id, bill: cur.no })}>View CC form</Btn></div> : <P className="small">No bills yet.</P>}
          </Block>
          {!hasFinal && !e.closed && (
            <Block className="card" id="blPrep" style={{ marginTop: 14 }}>
              <H2>Prepare a bill</H2>
              <Block className="row">
                <div className="seg" role="group" aria-label="Bill type"><Btn className={!final ? 'on' : ''} onClick={() => setFinal(false)}>Part bill</Btn><Btn className={final ? 'on' : ''} onClick={() => setFinal(true)}>1st &amp; final / final bill</Btn></div>
                <span className="small">{pending.length} DGM-checked entries will be included.</span>
              </Block>
              <H3 style={{ marginTop: 12 }}>Billing checklist</H3>
              <div className="chk"><Tag className={'tag ' + (openHazards(p).length ? 'acc' : 'ok')}>{openHazards(p).length ? 'Fix' : 'OK'}</Tag>SPT safety compliance – no unresolved hazards</div>
              <div className="chk"><Tag className={'tag ' + (qcState(p).failed.length ? 'acc' : 'ok')}>{qcState(p).failed.length ? 'Fix' : 'OK'}</Tag>QC compliance – no failed tests</div>
              {final && <div className="chk"><Tag className={'tag ' + (hasForm(p, 'Completion safety review') ? 'ok' : 'acc')}>{hasForm(p, 'Completion safety review') ? 'OK' : 'Fix'}</Tag>Completion safety review filed</div>}
              <Lbl className="chk"><Inp type="checkbox" checked={cc} onChange={(x) => setCc(x.target.checked)} /> CC forms for {final ? 'final' : 'part'} bill attached (Manager)</Lbl>
              {blocks.length > 0 && <Block className="note bad">{blocks.map((x, i) => <div key={i}>• {x}</div>)}</Block>}
              <Btn className="btn a" data-act="prepareBill" disabled={blocks.length > 0 || !cc} onClick={prepare}>Generate {nextNo}</Btn>
            </Block>
          )}
        </Section>
        <Section>
          {cur && <Block className="card"><H2>{cur.no} – approval &amp; payment</H2>
            <Chain name="bill" state={cur} onAct={act} doneText={'Payment released on ' + (cur.paidOn || '') + ' by digital pass order; ERP / accounts updated.'} /></Block>}
          <Block className="card" style={{ marginTop: 14 }}>
            <H2>Deductions – remittance tracking</H2>
            <div className="scroll"><Tbl><THead><Tr><Th>Deduction</Th><Th>Remit to</Th><Th>Status</Th></Tr></THead><TBody>
              {[['it', 'Income-tax TDS', 'Income Tax Dept (Form 26Q)', true], ['gst', 'GST TDS', 'GSTN (GSTR-7)', true], ['cess', 'Labour cess', 'Building & Other Construction Workers Welfare Board', false], ['seig', 'Seigniorage', 'Mines & Geology Dept', false]].map(([k, n, to, def]) => {
                const done = (e.remit || {})[k] ?? def;
                return <Tr key={k}><Td>{n}</Td><Td>{to}</Td><Td>{done ? <Tag className="tag ok">Remitted</Tag> : <Btn className="btn sm" onClick={() => { updW((x) => { x.exec.remit = { ...(x.exec.remit || {}), [k]: true }; }); toast(n + ' remittance recorded by Finance'); }}>Due by 10th – mark remitted</Btn>}</Td></Tr>;
              })}
            </TBody></Tbl></div>
            <P className="small">Deduction rates are configurable and to be confirmed with HMWSSB Finance.</P>
          </Block>
          <Block className="card" id="blSec" style={{ marginTop: 14 }}>
            <H2>Securities</H2>
            <Tbl><TBody>
              <Tr><Td>Bank guarantee</Td><Td>{e.bgValidTill ? 'valid till ' + e.bgValidTill : '—'}</Td></Tr>
              <Tr><Td>FSD</Td><Td>{e.fsdReleased ? <Tag className="tag ok">Released</Tag> : e.closed ? <Btn className="btn sm g" onClick={() => { updW((x) => { x.exec.fsdReleased = today(); }); toast('FSD released on successful completion'); }}>Release FSD</Btn> : <span className="small">Released on successful completion</span>}</Td></Tr>
              <Tr><Td>EMD</Td><Td>{e.emdReleased
                ? <Tag className="tag ok">Released {e.emdReleased}</Tag>
                : !e.completedOn ? <span className="small">Released 2 years after completion (defect liability period)</span>
                : today() >= addYears(e.completedOn, 2)
                  // defect liability period of 2 years is over (tender 2.2.1.11): Finance can release the EMD
                  ? <Btn className="btn sm g" onClick={() => { updW((x) => { x.exec.emdReleased = today(); }); toast('EMD released – defect liability period over'); }}>Release EMD</Btn>
                  : <span className="small">Due on {addYears(e.completedOn, 2)} – end of the 2-year defect liability period</span>}</Td></Tr>
            </TBody></Tbl>
          </Block>
        </Section>
      </div>
    </>
  );
}
