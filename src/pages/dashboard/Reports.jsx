// Reports & Registers: budget monitoring, estimate value by head, ageing of pending approvals and the
// AS / TS register (with LOA / WO numbers). Each report can be exported to Excel (CSV), Word or print.
import React from 'react';
import { useStore } from '../../state/store.jsx';
import { HEADS } from '../../lib/constants.js';
import { totalOf } from '../../lib/estimate.js';
import { stepRole, statusOf } from '../../lib/workflow.js';
import { amt, rs } from '../../lib/format.js';
import { contractValue, billCalc, CHAINS } from '../../lib/execution.js';
import { Exportable } from '../../components/common.jsx';
import { PROP_COLS, proposalRows } from '../../components/Drill.jsx';
import { H1, H2, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// Department budgets 2026-27 by head of works (sample; from the Finance / ERP system in production)
const BUDGET = { Budget: 4.5e7, AMS: 1.2e7, LOC: 0.8e7, Projects: 4.0e7, Transmission: 18.0e7, Electrical: 0.6e7, 'Other O&M works': 1.0e7, Stores: 0.5e7, 'SWC works (DCW)': 0.7e7, SPT: 0.4e7 };

// Real-time cost monitoring against department budgets (tender 2.1.2.3 / 2.2.2 (4))
function BudgetMonitor({ ps }) {
  const { setDrill } = useStore();
  const rows = HEADS.map((h) => {
    const list = ps.filter((p) => p.head === h);
    const ear = list.filter((p) => p.fcn).reduce((s, p) => s + totalOf(p), 0);
    const com = list.filter((p) => p.step >= 15).reduce((s, p) => s + contractValue(p), 0);
    const spent = list.filter((p) => p.exec).reduce((s, p) => s + p.exec.bills.filter((b) => b.step >= 6).reduce((a, b) => a + billCalc(p, b.ids, b.final).net, 0), 0);
    return { h, b: BUDGET[h] || 0, ear, com, spent, list };
  });
  const tot = rows.reduce((a, r) => ({ b: a.b + r.b, ear: a.ear + r.ear, com: a.com + r.com, spent: a.spent + r.spent }), { b: 0, ear: 0, com: 0, spent: 0 });
  const pct = (v, b) => (b ? Math.round((v / b) * 100) : 0);
  // drill-down: the works behind a budget head (or all heads)
  const show = (h, list) => setDrill({
    title: 'Budget monitoring – ' + h, sub: 'Works charged to this head, with earmarked, committed and paid amounts. Click a work to open it.',
    cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'FCN' }, { h: 'Earmarked', n: true }, { h: 'Committed', n: true }, { h: 'Paid', n: true }],
    rows: list.map((p) => {
      const paid = p.exec ? p.exec.bills.filter((b) => b.step >= 6).reduce((a, b) => a + billCalc(p, b.ids, b.final).net, 0) : 0;
      return { c: [p.id, p.name, p.fcn || '—', p.fcn ? amt(totalOf(p)) : '—', p.step >= 15 ? amt(contractValue(p)) : '—', paid ? amt(paid) : '—'], open: { v: p.exec ? 'bills' : 'workflow', sel: p.id, execSel: p.exec ? p.id : undefined } };
    }),
    page: { v: 'proposals', label: 'Open in All Proposals', filt: { head: h === 'All heads' ? '' : h, grp: '', q: '' } },
  });
  return (
    <Section className="card w" style={{ marginTop: 14 }}><H2>Budget monitoring – cost against department budgets (2026-27)</H2>
      <P className="small" style={{ marginTop: 0 }}>Earmarked = estimates with Finance Concurrence Number (FCN); committed = concluded agreements; spent = net payments released. Updated as soon as an FCN, agreement or payment is recorded.</P>
      <Exportable name="budget-monitoring"><div className="scroll"><Tbl>
        <THead><Tr><Th>Head of works</Th><Th className="n">Budget</Th><Th className="n">Earmarked (FCN)</Th><Th className="n">Committed (agreements)</Th><Th className="n">Spent (paid)</Th><Th className="n">Available</Th><Th>Utilisation</Th></Tr></THead>
        <TBody>
          {rows.map((r) => { const u = pct(r.ear, r.b); return (
            <Tr key={r.h} className="click" onClick={() => show(r.h, r.list)}><Td>{r.h}</Td><Td className="n">{amt(r.b)}</Td><Td className="n">{amt(r.ear)}</Td><Td className="n">{amt(r.com)}</Td><Td className="n">{amt(r.spent)}</Td>
              <Td className="n">{r.b - r.ear < 0 ? <Tag className="tag acc">{amt(r.b - r.ear)}</Tag> : amt(r.b - r.ear)}</Td>
              <Td style={{ minWidth: 140 }}><div style={{ height: 8, borderRadius: 4, background: 'var(--field)', overflow: 'hidden' }}><div style={{ width: Math.min(100, u) + '%', height: '100%', background: u > 100 ? 'var(--acc, #dc2626)' : u > 80 ? '#f59e0b' : '#16a34a' }} /></div><span className="small">{u}% earmarked · {pct(r.spent, r.b)}% spent</span></Td></Tr>
          ); })}
          <Tr className="tot click" onClick={() => show('All heads', ps)}><Td>Total</Td><Td className="n">{amt(tot.b)}</Td><Td className="n">{amt(tot.ear)}</Td><Td className="n">{amt(tot.com)}</Td><Td className="n">{amt(tot.spent)}</Td><Td className="n">{amt(tot.b - tot.ear)}</Td><Td>{pct(tot.ear, tot.b)}% earmarked</Td></Tr>
        </TBody>
      </Tbl></div></Exportable>
      <P className="small">Budget figures are sample values; in the system they come from the Finance / ERP module.</P>
    </Section>
  );
}

function ContractRegister({ proposals }) {
  const status = (record, chain) => record?.step >= CHAINS[chain].length ? 'Approved' : record?.step > 0 ? 'In review' : 'Draft';
  return <Section className="card w" style={{ marginTop: 14 }}>
    <H2>Contract &amp; Completion Register</H2>
    <Exportable name="contract-completion-register"><div className="scroll"><Tbl>
      <THead><Tr><Th>Work</Th><Th>Working estimate</Th><Th>Deviation</Th><Th>Time extensions</Th><Th>Price adjustment</Th><Th>Completion</Th></Tr></THead>
      <TBody>{proposals.length ? proposals.map(({ id, name, exec }) =>
        <Tr key={id}><Td>{id}<br />{name}</Td><Td>{status(exec.wk, 'wk')}</Td><Td>{status(exec.dev, 'dev')}</Td>
          <Td>{exec.eoat?.length || 0}</Td><Td>{status(exec.pa, 'pa')}</Td><Td>{exec.closed ? exec.completedOn || 'Closed' : 'Open'}</Td></Tr>
      ) : <Tr><Td colSpan={6}>No works in this register yet.</Td></Tr>}</TBody>
    </Tbl></div></Exportable>
  </Section>;
}

export default function Reports({ go }) {
  const { S, update, setDrill } = useStore();
  const ps = S.proposals.filter((p) => !p.sample && !p.rejected);
  const headDrill = (h) => setDrill({ title: 'Estimates – ' + h, sub: 'Click a proposal to open it.', cols: PROP_COLS, rows: proposalRows(ps.filter((p) => p.head === h), statusOf, totalOf, amt), page: { v: 'proposals', label: 'Open in All Proposals', filt: { head: h, grp: '', q: '' } } });
  const byHead = HEADS.map((h) => [h, ps.filter((p) => p.head === h).reduce((s, p) => s + totalOf(p), 0), ps.filter((p) => p.head === h).length]).filter((x) => x[2]);
  const mx = Math.max(...byHead.map((x) => x[1]), 1);
  const pend = ps.filter((p) => p.step > 0 && p.step < 15).map((p) => {
    const last = p.hist[p.hist.length - 1];
    const d = last ? Math.max(0, Math.round((Date.now() - new Date(last.at.replace(' ', 'T'))) / 864e5)) : 0;
    return { p, d };
  }).sort((a, b) => b.d - a.d);
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };
  return (
    <>
      <H1>Reports &amp; Registers</H1>
      <P className="sub">Role-based registers and dashboards. Every report exports to Excel and PDF in the system.</P>
      <div className="grid g2">
        <Section className="card w"><H2>Estimate value by head of works</H2>
          <div className="bars">{byHead.map(([h, v, n]) => <div key={h} className="r drillable" onClick={() => headDrill(h)} title="Click to see the proposals"><span>{h} ({n})</span><div className="t" style={{ width: (v / mx) * 100 + '%' }} /><b>{amt(v)}</b></div>)}</div>
        </Section>
        <Section className="card w"><H2>Pending approvals – ageing</H2>
          <Exportable name="pending-ageing"><div className="scroll"><Tbl><THead><Tr><Th>Proposal</Th><Th>With</Th><Th className="n">Days pending</Th></Tr></THead>
            <TBody>{pend.map(({ p, d }) => <Tr key={p.id} className="click" onClick={() => open(p.id)}><Td>{p.id}<br /><span className="small">{p.name.slice(0, 60)}</span></Td><Td>{stepRole(p, p.step)}</Td><Td className="n">{d > 7 ? <Tag className="tag acc">{d}</Tag> : d}</Td></Tr>)}</TBody></Tbl></div></Exportable>
        </Section>
      </div>
      <BudgetMonitor ps={ps} />
      {S.module === 'm3' && <ContractRegister proposals={S.proposals.filter((p) => p.exec && !p.rejected)} />}
      <Section className="card w" style={{ marginTop: 14 }}><H2>AS / TS register</H2>
        <Exportable name="as-ts-register"><div className="scroll"><Tbl><THead><Tr><Th>Proposal</Th><Th>FCN</Th><Th>AS no.</Th><Th>TS no.</Th><Th className="n">Sanctioned value</Th><Th>LOA / WO</Th></Tr></THead>
          <TBody>{ps.filter((p) => p.fcn).map((p) => <Tr key={p.id} className="click" onClick={() => open(p.id)}><Td>{p.id}</Td><Td>{p.fcn}</Td><Td>{p.asNo || '—'}</Td><Td>{p.tsNo || '—'}</Td><Td className="n">{rs(totalOf(p))}</Td><Td>{p.loa || '—'}</Td></Tr>)}</TBody></Tbl></div></Exportable>
      </Section>
    </>
  );
}
