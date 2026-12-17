// Bids & LOA / Work Orders (step 12): bids received against each tender, comparative statement
// (L1, L2 …), and the Letter of Acceptance (ECV above ₹10 lakh, by the Director) or Work Order
// (by the tender calling authority). Bidders come from the agency master.

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, Select } from '../../components/common.jsx';
import { lowestBid } from '../../lib/workflow.js';
import { totalOf } from '../../lib/estimate.js';
import { inr, rs, amt } from '../../lib/format.js';
import { downloadCSV } from '../../lib/export.js';
import { tenderWorks, tenderStage, rankedBids, ecvOf, bidAmount, contractValue, stepDate, agenciesOf, agencyExpired, whoHolds, isAgencyBid, agencyOfBid, bidName } from '../../lib/tender.js';
import { Block, Btn, H1, H2, Inp, Lbl, Lnk, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function Bids({ go }) {
  const { S, update, toast, setModal } = useStore();
  const list = tenderWorks(S, 12).filter((p) => p.tender);
  // the work chosen here stays chosen on the other Tendering pages (BOQ → Bids → Agreements)
  const sel = S.tSel;
  const setSel = (id) => update((s) => { s.tSel = id; });
  const p = list.find((x) => x.id === sel) || list[0];
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };
  const issued = list.filter((x) => x.step > 12);

  return (
    <>
      <H1>Bids &amp; LOA / Work Orders</H1>
      <P className="sub">When the bid date is over, the bids are opened and compared. The lowest bidder (L1) is the successful agency. For works above ₹10 lakh the Director issues a Letter of Acceptance (LOA); smaller works get a Work Order (WO).</P>
      <div className="kpis">
        <Kpi k="k4" icon="gavel" label="Tenders under evaluation" value={list.filter((x) => x.step === 12).length} small="Bids to compare" />
        <Kpi k="k2" icon="shield" label="LOA issued" value={issued.filter((x) => (x.loa || '').startsWith('LOA')).length} small="ECV above ₹10 lakh" />
        <Kpi k="k3" icon="pen" label="Work Orders issued" value={issued.filter((x) => (x.loa || '').startsWith('WO')).length} small="ECV up to ₹10 lakh" />
        <Kpi k="k5" icon="pipe" label="Contract value awarded" value={amt(issued.reduce((s, x) => s + contractValue(x), 0))} small="At L1 quoted %" />
      </div>

      {!list.length ? (
        <Block className="card"><Block className="note i" style={{ margin: 0 }}>No tender has been published yet. Bids appear here after the GM publishes a tender (see <Lnk href="#tenders">BOQ &amp; Tenders</Lnk>).</Block></Block>
      ) : (
        <>
          <Section className="card w">
            <H2>LOA / Work Order register</H2>
            <div className="scroll"><Tbl>
              <THead><Tr><Th>Proposal</Th><Th>Name of work</Th><Th>Tender notice</Th><Th className="n">Bids</Th><Th>L1 agency</Th><Th className="n">L1 %</Th><Th className="n">Contract value</Th><Th>LOA / WO no.</Th><Th>Date</Th><Th>Stage</Th></Tr></THead>
              <TBody>{list.map((x) => { const l1 = lowestBid(x); const st = tenderStage(x); return (
                <Tr key={x.id} className="click" onClick={() => setSel(x.id)} style={p && p.id === x.id ? { background: '#eef5fd' } : undefined}>
                  <Td><b>{x.id}</b></Td><Td>{x.name}</Td><Td>{x.tender.notice}</Td><Td className="n">{(x.tender.bids || []).length}</Td>
                  <Td>{bidName(l1) || '—'}</Td><Td className="n">{l1.n ? l1.q + '%' : '—'}</Td><Td className="n">{rs(contractValue(x))}</Td>
                  <Td>{x.loa || '—'}</Td><Td>{stepDate(x, 12) || '—'}</Td><Td><Tag className={'tag ' + st.cls}>{st.t}</Tag></Td>
                </Tr>
              ); })}</TBody>
            </Tbl></div>
            <Block className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <Btn className="btn sm" onClick={() => downloadCSV([['Proposal', 'Name of work', 'Tender notice', 'Bids', 'L1 agency', 'L1 %', 'Contract value (Rs)', 'LOA / WO no.', 'Date'],
                ...list.map((x) => { const l1 = lowestBid(x); return [x.id, x.name, x.tender.notice, (x.tender.bids || []).length, bidName(l1), l1.q, contractValue(x), x.loa || '', stepDate(x, 12)]; })], 'loa-wo-register.csv')}>Export Excel (CSV)</Btn>
            </Block>
          </Section>
          {p && <BidPanel key={p.id} p={p} S={S} update={update} toast={toast} setModal={setModal} open={open} />}
        </>
      )}
    </>
  );
}

function BidPanel({ p, S, update, toast, setModal, open }) {
  const editable = p.step === 12 && !p.rejected;
  const bids = rankedBids(p);
  const l1 = bids[0] || { n: '', q: 0 };
  const ecv = ecvOf(p);
  const ags = agenciesOf(S).filter((a) => a.status !== 'Suspended');
  const free = ags.filter((a) => !(p.tender.bids || []).some((b) => isAgencyBid(b, a)));
  const [add, setAdd] = useState({ a: '', q: '' });
  const holder = whoHolds(p);
  const isLoa = p.loa ? p.loa.startsWith('LOA') : totalOf(p) > 1e6; // same rule as the approval step

  const updBids = (fn) => update((s) => { const x = s.proposals.find((y) => y.id === p.id); fn(x.tender.bids); });
  const addBid = () => {
    const a = ags.find((x) => x.id === add.a);
    if (!a) { toast('Choose an agency'); return; }
    if (agencyExpired(a)) { toast(a.n + ' – registration expired on ' + a.valid + '. Renew it in Agencies first.'); return; }
    if (add.q === '' || isNaN(+add.q)) { toast('Enter the quoted %'); return; }
    updBids((b) => { b.push({ n: a.n, a: a.id, q: +add.q }); });
    setAdd({ a: '', q: '' });
    toast('Bid of ' + a.n + ' added');
  };

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', marginTop: 14 }}>
      <Section className="card w">
        <H2>Comparative statement – {p.id}</H2>
        <P className="small">{p.name} · {p.tender.notice}{p.tender.due ? ' · bids due ' + p.tender.due : ''} · ECV {rs(ecv)}. Quoted % is below (–) or above (+) the ECV.</P>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Rank</Th><Th>Bidder</Th><Th className="n">Quoted %</Th><Th className="n">Quoted amount (₹)</Th><Th className="n">vs ECV (₹)</Th>{editable && <Th></Th>}</Tr></THead>
          <TBody>{bids.map((b) => {
            const i = p.tender.bids.findIndex((x) => x.n === b.n);
            const ag = agencyOfBid(S, b);
            return (
              <Tr key={b.n}>
                <Td>{b.rank === 'L1' ? <Tag className="tag ok">L1</Tag> : b.rank}</Td>
                <Td>{bidName(b)}{ag && agencyExpired(ag) && <> <Tag className="tag warn">Registration expired</Tag></>}</Td>
                <Td className="n">{editable
                  ? <Inp type="number" step="0.01" value={b.q} onChange={(e) => updBids((x) => { x[i].q = +e.target.value; })} style={{ width: 90, textAlign: 'right' }} aria-label={'Quoted % of ' + b.n} />
                  : b.q + '%'}</Td>
                <Td className="n">{inr(bidAmount(p, b.q))}</Td>
                <Td className="n">{inr(bidAmount(p, b.q) - ecv)}</Td>
                {editable && <Td><Btn className="btn sm" disabled={bids.length <= 1} onClick={() => updBids((x) => { x.splice(i, 1); })} title="Remove this bid">×</Btn></Td>}
              </Tr>
            );
          })}</TBody>
        </Tbl></div>
        {editable && (
          <Block className="row" style={{ marginTop: 10, alignItems: 'flex-end' }}>
            <Lbl className="f" style={{ minWidth: 260 }}>Add a bid from the agency master
              <Select value={add.a} onChange={(v) => setAdd({ ...add, a: v })} options={[['', free.length ? '— choose agency —' : 'All agencies have bid'], ...free.map((a) => [a.id, a.n + (agencyExpired(a) ? ' (expired)' : '')])]} />
            </Lbl>
            <Lbl className="f" style={{ width: 130 }}>Quoted %<Inp type="number" step="0.01" value={add.q} onChange={(e) => setAdd({ ...add, q: e.target.value })} /></Lbl>
            <Btn className="btn" onClick={addBid} disabled={!free.length}>Add bid</Btn>
            <Lnk className="small" href="#agencies">Register a new agency</Lnk>
          </Block>
        )}
        {!editable && <P className="small" style={{ marginTop: 8 }}>Bids are locked after the {isLoa ? 'LOA' : 'Work Order'} is issued.</P>}
      </Section>

      <Section className="card w">
        <H2>{p.step > 12 ? (isLoa ? 'Letter of Acceptance' : 'Work Order') : 'Result of evaluation'}</H2>
        <Tbl><TBody>
          <Tr><Th>Successful agency (L1)</Th><Td><b>{bidName(l1)}</b></Td></Tr>
          <Tr><Th>Quoted %</Th><Td>{l1.q}%</Td></Tr>
          <Tr><Th>Contract value</Th><Td>{rs(contractValue(p))}</Td></Tr>
          <Tr><Th>Issued as</Th><Td>{isLoa ? 'LOA by the Director (value above ₹10 lakh)' : 'Work Order by the tender calling authority'}</Td></Tr>
          {p.loa && <Tr><Th>LOA / WO no.</Th><Td>{p.loa}</Td></Tr>}
          {p.loa && <Tr><Th>Date</Th><Td>{stepDate(p, 12)}</Td></Tr>}
        </TBody></Tbl>
        <Block className="row" style={{ marginTop: 10 }}>
          {p.loa ? (
            <>
              <Btn className="btn sm" onClick={() => setModal({ kind: 'loa', pid: p.id })}>Preview / print {isLoa ? 'LOA' : 'Work Order'}</Btn>
              <Lnk className="btn sm a" href="#agreements" onClick={() => update((s) => { s.tSel = p.id; })}>Schedule A &amp; Agreement →</Lnk>
            </>
          ) : (
            <>
              <Block className="note" style={{ width: '100%' }}>The <b>{holder}</b> approves the tender and issues the {isLoa ? 'LOA' : 'Work Order'} to L1 in Approvals &amp; Sanctions, with a digital signature.</Block>
              <Btn className="btn a" onClick={() => open(p.id)}>{S.role === holder ? 'Approve tender & issue ' + (isLoa ? 'LOA' : 'WO') : 'Open in Approvals'} →</Btn>
            </>
          )}
        </Block>
      </Section>
    </div>
  );
}
