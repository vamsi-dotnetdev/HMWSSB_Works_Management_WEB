// Schedule A & Agreements (steps 13–14): Schedule A = BOQ rates at the accepted tender %,
// approved by the GM; then the Manager uploads the signed agreement (no., date, completion period).
// This page is the agreement register with completion dates, EMD / FSD and Schedule A.

import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi } from '../../components/common.jsx';
import { genAbs, sizeTxt } from '../../lib/estimate.js';
import { lowestBid } from '../../lib/workflow.js';
import { inr, rs, amt, r2 } from '../../lib/format.js';
import { downloadCSV } from '../../lib/export.js';
import { tenderWorks, tenderStage, contractValue, securities, addMonths, daysTo, stepDate, whoHolds, bidName } from '../../lib/tender.js';
import { Block, Btn, H1, H2, Lnk, P, Section, TBody, TFoot, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function Agreements({ go }) {
  const { S, update, setModal } = useStore();
  const list = tenderWorks(S, 13);
  // the work chosen here stays chosen on the other Tendering pages (BOQ → Bids → Agreements)
  const sel = S.tSel;
  const setSel = (id) => update((s) => { s.tSel = id; });
  const p = list.find((x) => x.id === sel) || list[0];
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };
  const done = list.filter((x) => x.step >= 15 && x.agr);
  const endOf = (x) => (x.agr ? addMonths(x.agr.dt, x.agr.months) : '');

  return (
    <>
      <H1>Schedule A &amp; Agreements</H1>
      <P className="sub">Schedule A is the BOQ at the rate the agency quoted (for example 3.1% below). The GM approves it. Then the agency signs the agreement and the Manager uploads it. After that the work goes to execution (e-MBook).</P>
      <div className="kpis">
        <Kpi k="k3" icon="pen" label="Schedule A pending" value={list.filter((x) => x.step === 13).length} small="With the GM" />
        <Kpi k="k4" icon="doc" label="Agreement to be signed" value={list.filter((x) => x.step === 14).length} small="With the Manager" />
        <Kpi k="k5" icon="pipe" label="Agreements concluded" value={done.length} small={amt(done.reduce((s, x) => s + contractValue(x), 0)) + ' contract value'} />
        <Kpi k="k1" icon="inbox" label="Completion due in 30 days" value={done.filter((x) => { const d = daysTo(endOf(x)); return d !== null && d >= 0 && d <= 30; }).length} small="From agreement date + period" />
      </div>

      {!list.length ? (
        <Block className="card"><Block className="note i" style={{ margin: 0 }}>No LOA / Work Order has been issued yet. Works come here after the LOA (see <Lnk href="#bids">Bids &amp; LOA / Work Orders</Lnk>).</Block></Block>
      ) : (
        <>
          <Section className="card w">
            <H2>Agreement register</H2>
            <div className="scroll"><Tbl>
              <THead><Tr><Th>Proposal</Th><Th>Name of work</Th><Th>Agency</Th><Th>LOA / WO</Th><Th className="n">Contract value</Th><Th>Agreement no.</Th><Th>Date</Th><Th className="n">Months</Th><Th>Completion due</Th><Th>Stage</Th></Tr></THead>
              <TBody>{list.map((x) => { const st = tenderStage(x); const end = endOf(x); const d = daysTo(end); return (
                <Tr key={x.id} className="click" onClick={() => setSel(x.id)} style={p && p.id === x.id ? { background: '#eef5fd' } : undefined}>
                  <Td><b>{x.id}</b></Td><Td>{x.name}</Td><Td>{bidName(lowestBid(x))}</Td><Td>{x.loa || '—'}</Td><Td className="n">{rs(contractValue(x))}</Td>
                  <Td>{x.agr ? x.agr.no : '—'}</Td><Td>{x.agr ? x.agr.dt : '—'}</Td><Td className="n">{x.agr ? x.agr.months : '—'}</Td>
                  <Td>{end || '—'}{end && d !== null && d < 0 ? <> <Tag className="tag warn">Over by {-d} days</Tag></> : null}</Td>
                  <Td><Tag className={'tag ' + st.cls}>{st.t}</Tag></Td>
                </Tr>
              ); })}</TBody>
            </Tbl></div>
            <Block className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <Btn className="btn sm" onClick={() => downloadCSV([['Proposal', 'Name of work', 'Agency', 'LOA / WO', 'Contract value (Rs)', 'Agreement no.', 'Agreement date', 'Months', 'Completion due', 'Stage'],
                ...list.map((x) => [x.id, x.name, bidName(lowestBid(x)), x.loa || '', contractValue(x), x.agr ? x.agr.no : '', x.agr ? x.agr.dt : '', x.agr ? x.agr.months : '', endOf(x), tenderStage(x).t])], 'agreement-register.csv')}>Export Excel (CSV)</Btn>
            </Block>
          </Section>
          {p && <AgreementDetail p={p} S={S} open={open} setModal={setModal} go={go} />}
        </>
      )}
    </>
  );
}

function AgreementDetail({ p, S, open, setModal, go }) {
  const g = genAbs(p);
  const l1b = lowestBid(p); const l1 = { ...l1b, n: bidName(l1b) };
  const f = 1 + l1.q / 100;
  const sec = securities(p);
  const holder = whoHolds(p);
  const saCSV = () => downloadCSV([
    ['Schedule A'], ['Name of work', p.name], ['Agency', l1.n], ['Accepted tender %', l1.q], [],
    ['S.No', 'SoR code', 'Description', 'Unit', 'Quantity', 'BOQ rate (Rs)', 'Agreement rate (Rs)', 'Amount (Rs)'],
    ...g.rows.map((r, i) => [i + 1, r.item, (r.it ? r.it.n : r.item) + (r.it && sizeTxt(r.it, r) ? ' – ' + sizeTxt(r.it, r) : ''), r.it ? r.it.u : '', r.q, r.rate, r2(r.rate * f), r2(r.amt * f)]),
    [], ['', '', 'Contract value', '', '', '', '', contractValue(p)],
  ], 'ScheduleA-' + p.id.replace(/\W+/g, '-') + '.csv');

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', marginTop: 14 }}>
      <Section className="card w">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0, padding: 0, border: 0 }}>Schedule A – {p.id}</H2>
          <Block className="row">
            <Btn className="btn sm" onClick={() => setModal({ kind: 'sa', pid: p.id })}>Preview / print Schedule A</Btn>
            <Btn className="btn sm" onClick={saCSV}>Download (Excel CSV)</Btn>
          </Block>
        </Block>
        <P className="small" style={{ marginTop: 6 }}>{p.name} · BOQ rates × (1 {l1.q < 0 ? '−' : '+'} {Math.abs(l1.q)}%) quoted by {l1.n}{p.step > 13 ? ' · approved by the GM on ' + stepDate(p, 13) : ''}.</P>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>#</Th><Th>Description</Th><Th>Unit</Th><Th className="n">Quantity</Th><Th className="n">BOQ rate (₹)</Th><Th className="n">Agreement rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>{g.rows.map((r, i) => (
            <Tr key={i}><Td>{i + 1}</Td><Td>{r.it ? r.it.n : r.item}{r.it && sizeTxt(r.it, r) ? ' – ' + sizeTxt(r.it, r) : ''}</Td><Td>{r.it ? r.it.u : ''}</Td><Td className="n">{inr(r.q, 3)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.rate * f)}</Td><Td className="n">{inr(r.amt * f)}</Td></Tr>
          ))}</TBody>
          <TFoot><Tr><Th colSpan={6}>Contract value</Th><Th className="n">{inr(contractValue(p))}</Th></Tr></TFoot>
        </Tbl></div>
      </Section>

      <Section className="card w">
        <H2>Agreement</H2>
        <Tbl><TBody>
          <Tr><Th>Agency</Th><Td><b>{l1.n}</b></Td></Tr>
          <Tr><Th>LOA / WO</Th><Td>{p.loa} {stepDate(p, 12) && <span className="small">({stepDate(p, 12)})</span>}</Td></Tr>
          <Tr><Th>Contract value</Th><Td>{rs(contractValue(p))}</Td></Tr>
          <Tr><Th>EMD (1% of ECV)</Th><Td>{rs(sec.emd)}</Td></Tr>
          <Tr><Th>FSD (2.5% of contract value)</Th><Td>{rs(sec.fsd)}</Td></Tr>
          {p.agr && <>
            <Tr><Th>Agreement no.</Th><Td>{p.agr.no}</Td></Tr>
            <Tr><Th>Agreement date</Th><Td>{p.agr.dt}</Td></Tr>
            <Tr><Th>Completion period</Th><Td>{p.agr.months} months – due {addMonths(p.agr.dt, p.agr.months)}</Td></Tr>
          </>}
        </TBody></Tbl>
        {p.step >= 15 ? (
          <Block className="note ok" style={{ marginTop: 10 }}>Agreement concluded. The work is handed over for execution – measurements are recorded in the e-MBook.
            <Block className="row" style={{ marginTop: 8 }}><Btn className="btn sm" onClick={() => open(p.id)}>Approval trail</Btn></Block>
          </Block>
        ) : (
          <>
            <Block className="note" style={{ marginTop: 10 }}>{p.step === 13
              ? <>The <b>{holder}</b> checks and approves Schedule A in Approvals &amp; Sanctions.</>
              : <>The <b>{holder}</b> enters the agreement no., completion period and uploads the signed agreement (PDF).</>}</Block>
            <Btn className="btn a" onClick={() => open(p.id)}>{S.role === holder ? (p.step === 13 ? 'Approve Schedule A' : 'Upload signed agreement') : 'Open in Approvals'} →</Btn>
          </>
        )}
      </Section>
    </div>
  );
}
