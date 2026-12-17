// Execution sections of the main Dashboard (Module II and Module III): progress, safety, billing,
// monthly payments, insights and deviations across every work under execution.
// (These were the separate "Execution Dashboard" page; they now sit on the Dashboard of the module they belong to.)

import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Select } from '../../components/common.jsx';
import { dashboardWorks, paidBills, workBills, workDeviations, workProgress } from './execMetrics.js';
import { openHazards, contractValue, CHAINS } from '../../lib/execution.js';
import { canOpen } from '../../lib/modules.js';
import { amt, rs } from '../../lib/format.js';
import { Block, H2, Lbl, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// stage of a work under execution
export const stageOf = (p) => (p.exec && p.exec.closed ? 'Completed' : p.exec && p.exec.emb && p.exec.emb.step >= 3 ? 'In progress' : 'Not started');

// data shared by the sections: works, bills (paid / in approval) and a helper to open a work on a page
function useExec(go) {
  const { S, update } = useStore();
  const { works, ex } = dashboardWorks(S.proposals);
  const open = (id, v) => { update((s) => { s.execSel = id; }); go(v); };
  return { S, works, ex, open };
}

const eoatState = (p) => { const o = p.exec.eoat.filter((x) => x.step < (x.n > 1 ? CHAINS.eoatN : CHAINS.eoat1).length); return o.length ? o.map((x) => x.no).join(', ') + ' pending' : p.exec.eoat.length ? p.exec.eoat.length + ' approved' : '—'; };
const devState = (p) => { const d = p.exec.dev; return d.step >= CHAINS.dev.length ? 'Approved' : d.step > 0 ? 'With ' + CHAINS.dev[d.step][0] : workDeviations(p).some((r) => r.flag) ? 'Not submitted' : '—'; };
const billWho = (b) => (b.step >= CHAINS.bill.length ? 'Paid ' + (b.paidOn || '') : 'With ' + CHAINS.bill[b.step][0]);

// drill-down panel listing bills (used by the monthly payment summary)
function billDrill(setDrill, title, list) {
  setDrill({ title, sub: 'Click a bill to open it on the Bills & Payments page.',
    cols: [{ h: 'Work' }, { h: 'Agency' }, { h: 'Bill' }, { h: 'Status' }, { h: 'Gross', n: true }, { h: 'Net', n: true }],
    rows: list.map((x) => ({ c: [x.p.id, x.p.exec.agency, x.b.no, billWho(x.b), rs(x.c.gross || 0), rs(x.c.net)], open: { v: 'bills', execSel: x.p.id } })),
    foot: ['Total', '', list.length + ' bill(s)', '', rs(list.reduce((s, x) => s + (x.c.gross || 0), 0)), rs(list.reduce((s, x) => s + x.c.net, 0))] });
}

// Progress by work – click a work to open its e-MBook
export function ProgressSection({ go, id }) {
  const { works, open } = useExec(go);
  return (
    <Section className="card w" id={id}><H2>Progress by work</H2>
      <div className="bars">{works.map((p) => (
        <div key={p.id} className="r click" style={{ cursor: 'pointer' }} onClick={() => open(p.id, 'embook')}>
          <span className="small">{p.id}<br />{stageOf(p)}</span>
          <div style={{ background: 'var(--field)', borderRadius: 4 }}><div className="t" style={{ width: workProgress(p) + '%', background: stageOf(p) === 'Completed' ? '#16a34a' : openHazards(p).length ? '#e4572e' : '#1a73e8' }} /></div>
          <b>{workProgress(p)}%</b>
        </div>))}</div>
      {!works.length && <P className="small">No agreement has been concluded yet. Works appear here once the agreement is signed in Module I.</P>}
    </Section>
  );
}

// Safety – open hazards, incidents and penalties per work
export function SafetySection({ go }) {
  const { ex, open } = useExec(go);
  return (
    <Section className="card w"><H2>Safety</H2>
      <div className="scroll"><Tbl><THead><Tr><Th>Work</Th><Th>Open hazards</Th><Th>Incidents</Th><Th className="n">Penalties</Th></Tr></THead>
        <TBody>{ex.map((p) => <Tr key={p.id} className="click" onClick={() => open(p.id, 'safety')}><Td>{p.id}</Td><Td>{openHazards(p).length ? <Tag className="tag acc">{openHazards(p).length}</Tag> : <Tag className="tag ok">0</Tag>}</Td><Td>{p.exec.safety.incidents.filter((i) => i.status === 'Open').length} open</Td><Td className="n">{rs(p.exec.safety.penalties.reduce((s, x) => s + x.amt, 0))}</Td></Tr>)}</TBody></Tbl></div>
    </Section>
  );
}

// Billing – agency-wise: contract, paid, balance and bills in approval per work
export function BillingSection({ go }) {
  const { ex, open } = useExec(go);
  const paidNet = (p) => workBills(p).filter(({ b }) => b.step >= CHAINS.bill.length).reduce((sum, { c }) => sum + c.net, 0);
  return (
    <Section className="card w"><H2>Billing – agency-wise</H2>
      <div className="scroll"><Tbl><THead><Tr><Th>Work · agency</Th><Th className="n">Contract</Th><Th className="n">Paid (net, incl. GST)</Th><Th className="n">Balance</Th><Th>Bills in approval</Th></Tr></THead>
        <TBody>{ex.map((p) => {
          const paid = paidNet(p);
          const contract = contractValue(p);
          return <Tr key={p.id} className="click" onClick={() => open(p.id, 'bills')}>
            <Td>{p.id}<br /><span className="small">{p.exec.agency}</span></Td>
            <Td className="n">{amt(contract)}</Td>
            <Td className="n">{amt(paid)}</Td>
            <Td className="n">{amt(contract - paid)}</Td>
            <Td>{p.exec.bills.filter((b) => b.step < CHAINS.bill.length).map((b) => <Tag key={b.no} className="tag warn">{b.no} · {CHAINS.bill[b.step][0]}</Tag>)}</Td>
          </Tr>;
        })}</TBody></Tbl></div>
    </Section>
  );
}

// Monthly payment summary – click a month for its bills
export function MonthlySection({ go }) {
  const { setDrill } = useStore();
  const { S } = useStore();
  const paid = paidBills(S.proposals);
  const months = new Map();
  paid.forEach((x) => { const m = (x.b.paidOn || '').slice(0, 7) || '—'; const v = months.get(m) || { n: 0, net: 0 }; v.n++; v.net += x.c.net; months.set(m, v); });
  return (
    <Section className="card w"><H2>Monthly payment summary</H2>
      <div className="scroll"><Tbl><THead><Tr><Th>Month</Th><Th className="n">Bills paid</Th><Th className="n">Net paid to agencies</Th></Tr></THead>
        <TBody>{[...months.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([m, v]) => <Tr key={m} className="click" onClick={() => billDrill(setDrill, 'Bills paid – ' + m, paid.filter((x) => ((x.b.paidOn || '').slice(0, 7) || '—') === m))}><Td>{m}</Td><Td className="n">{v.n}</Td><Td className="n">{amt(v.net)}</Td></Tr>)}
          <Tr className="tot click" onClick={() => billDrill(setDrill, 'Bills paid to agencies', paid)}><Td>Total</Td><Td className="n">{paid.length}</Td><Td className="n">{amt(paid.reduce((s, x) => s + x.c.net, 0))}</Td></Tr></TBody></Tbl></div>
    </Section>
  );
}

// all insights; each one names the page it opens
function insights(ex) {
  const out = [];
  ex.forEach((p) => {
    const e = p.exec; if (!e || !e.start || e.closed) return;
    const months = (p.agr && p.agr.months) || 6;
    const elapsed = Math.min(100, Math.round(((Date.now() - new Date(e.start)) / 864e5 / (months * 30.4)) * 100));
    const prog = workProgress(p);
    const id = p.id;
    if (elapsed - prog > 15) out.push({ id, v: 'eoat', k: 'Delay risk', c: 'acc', t: `${p.id}: ${elapsed}% of time used but ${prog}% progress – likely to need an extension.` });
    else out.push({ id, v: 'embook', k: 'On track', c: 'ok', t: `${p.id}: ${prog}% progress against ${elapsed}% of time.` });
    const v = e.safety.forms.filter((f) => f.hazard).length + e.safety.incidents.length;
    if (v >= 2) out.push({ id, v: 'safety', k: 'Safety', c: 'warn', t: `${p.id}: ${v} hazards / incidents recorded – repeated violations, consider penalty and toolbox talk.` });
    const dv = workDeviations(p).filter((r) => r.flag);
    if (dv.length) out.push({ id, v: 'deviation', k: 'Deviation', c: 'warn', t: `${p.id}: ${dv.length} items beyond 10% (e.g. ${dv[0].label.slice(0, 50)}).` });
    if (e.bgValidTill) { const d = Math.round((new Date(e.bgValidTill) - new Date()) / 864e5); if (d <= 30) out.push({ id, v: 'bills', k: 'Bank guarantee', c: 'acc', t: `${p.id}: BG ${d < 0 ? 'expired' : 'expires in ' + d + ' days'} – alert sent to GM.` }); }
  });
  out.push({ v: 'gismap', k: 'Assets', c: '', t: 'Uppal Main Road stretch had 4 repeat repairs in 12 months – candidate for replacement in the next budget (sample).' });
  out.push({ v: 'gismap', k: 'Predictive', c: 'acc', t: 'Pipeline failure risk model: 3 stretches in Uppal and Ramanthapur scored above 70% (old CI mains with repeat repairs). See GIS Map → Pipeline failure risk (AI) (sample model).' });
  return out;
}

// Insights – only those that open a page of the selected module
export function InsightsSection({ go }) {
  const { S, ex, open } = useExec(go);
  const list = insights(ex).filter((x) => canOpen(S.module, x.v));
  return (
    <Section className="card w"><H2>Insights</H2>
      <P className="small" style={{ marginTop: 0 }}>Analytics on progress, safety, contracts and assets, with a predictive model for pipeline failure risk (sample model in the prototype; trained on HMWSSB GIS and MCC history in production).</P>
      {list.map((x, i) => <div key={i} className="chk drillable" title="Click to open" onClick={() => (x.id ? open(x.id, x.v) : go(x.v))}><Tag className={'tag ' + x.c}>{x.k}</Tag><span>{x.t}</span></div>)}
      {!list.length && <P className="small">No insights for this module yet.</P>}
    </Section>
  );
}

// Deviations – items beyond 10% per work, filtered by project, contractor or region (tender 2.3.1.8)
export function DeviationsSection({ go }) {
  const { ex, open } = useExec(go);
  const [fl, setFl] = React.useState({ work: '', agency: '', region: '' });
  const uniq = (a) => [...new Set(a)];
  const devList = ex.filter((p) => p.exec.emb && p.exec.emb.step >= 3).filter((p) => (!fl.work || p.id === fl.work) && (!fl.agency || p.exec.agency === fl.agency) && (!fl.region || (p.region || 'Region 2 (East)') === fl.region));
  return (
    <Section className="card w"><H2>Deviations</H2>
      <Block className="row" style={{ gap: 10, marginBottom: 8 }}>
        <Lbl className="f" style={{ minWidth: 200 }}>Project<Select value={fl.work} onChange={(v) => setFl({ ...fl, work: v })} options={[['', 'All works'], ...ex.map((p) => [p.id, p.id])]} /></Lbl>
        <Lbl className="f" style={{ minWidth: 200 }}>Contractor<Select value={fl.agency} onChange={(v) => setFl({ ...fl, agency: v })} options={[['', 'All contractors'], ...uniq(ex.map((p) => p.exec.agency)).map((a) => [a, a])]} /></Lbl>
        <Lbl className="f" style={{ minWidth: 200 }}>Region<Select value={fl.region} onChange={(v) => setFl({ ...fl, region: v })} options={[['', 'All regions'], ...uniq(ex.map((p) => p.region || 'Region 2 (East)')).map((a) => [a, a])]} /></Lbl>
      </Block>
      <div className="scroll"><Tbl><THead><Tr><Th>Work</Th><Th className="n">Items beyond 10%</Th><Th className="n">Excess (₹)</Th><Th className="n">Less (₹)</Th><Th>Deviation statement</Th><Th>EOAT</Th></Tr></THead>
        <TBody>{devList.map((p) => {
          const r = workDeviations(p);
          const plus = r.filter((x) => x.diff > 0).reduce((s, x) => s + x.amt, 0);
          const minus = r.filter((x) => x.diff < 0).reduce((s, x) => s + x.amt, 0);
          const d = p.exec.dev;
          return (
            <Tr key={p.id} className="click" onClick={() => open(p.id, 'deviation')}>
              <Td>{p.id}</Td><Td className="n">{r.filter((x) => x.flag).length}</Td><Td className="n">{rs(plus)}</Td><Td className="n">{rs(minus)}</Td>
              <Td>{d.step >= CHAINS.dev.length ? <Tag className="tag ok">Approved</Tag> : d.step > 0 ? <Tag className="tag warn">With {CHAINS.dev[d.step][0]}</Tag> : devState(p) === 'Not submitted' ? <Tag className="tag mute">Not submitted</Tag> : '—'}</Td>
              <Td className="small">{eoatState(p)}</Td>
            </Tr>
          );
        })}</TBody></Tbl></div>
    </Section>
  );
}
