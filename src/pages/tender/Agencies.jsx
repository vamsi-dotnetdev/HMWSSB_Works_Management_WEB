// Agencies (contractor master): registered agencies with class, GST, PAN and registration validity.
// Bids, LOA / Work Orders, agreements and e-MBook acceptance are linked to this master.
// New agencies can be registered; validity can be renewed and an agency suspended.

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, Field, Select } from '../../components/common.jsx';
import { ownProposals, lowestBid } from '../../lib/workflow.js';
import { downloadCSV } from '../../lib/export.js';
import { agenciesOf, agencyExpired, agencyRenewalDue, isAgencyBid } from '../../lib/tender.js';
import { Block, Btn, H1, H2, H3, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const CLASSES = ['Class I (Civil)', 'Class II (Civil)', 'Class III (Civil)', 'Class IV (Civil)', 'Class I (Electrical)', 'Class II (Electrical)'];
const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const blank = () => ({ n: '', cls: CLASSES[0], gst: '', pan: '', valid: '', ph: '', mail: '' });

export default function Agencies() {
  const { S, update, toast, setDrill } = useStore();
  const list = agenciesOf(S);
  const [f, setF] = useState(blank);
  const [q, setQ] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const ps = ownProposals(S.proposals);

  const bidsOf = (a) => ps.filter((p) => p.tender && (p.tender.bids || []).some((b) => isAgencyBid(b, a)));
  const wonOf = (a) => ps.filter((p) => p.loa && isAgencyBid(lowestBid(p), a));
  const execOf = (a) => S.proposals.filter((p) => p.exec && p.exec.agency === a.n);
  const statusOf = (a) => (a.status === 'Suspended' ? ['Suspended', 'warn'] : agencyExpired(a) ? ['Registration expired', 'warn'] : agencyRenewalDue(a) ? ['Renewal due', 'acc'] : ['Active', 'ok']);

  const save = (fn) => update((s) => { s.agencies = s.agencies || agenciesOf(S).map((a) => ({ ...a })); fn(s.agencies); });

  const gst = f.gst.trim().toUpperCase(); const pan = f.pan.trim().toUpperCase();
  const errs = [
    !f.n.trim() && 'agency name',
    !GST_RE.test(gst) && 'valid GST no. (15 characters, e.g. 36AAKFA1234B1Z5)',
    !PAN_RE.test(pan) && 'valid PAN (e.g. AAKFA1234B)',
    GST_RE.test(gst) && PAN_RE.test(pan) && gst.slice(2, 12) !== pan && 'PAN must match characters 3–12 of the GST no.',
    !f.valid && 'registration valid-till date',
    list.some((a) => a.gst === gst) && 'a GST no. not already registered',
  ].filter(Boolean);

  const add = () => {
    if (errs.length) { toast('Please enter: ' + errs.join('; ')); return; }
    const n = f.n.trim().startsWith('M/s') ? f.n.trim() : 'M/s ' + f.n.trim();
    const id = 'AG-' + String(Math.max(0, ...list.map((a) => +String(a.id).replace(/\D/g, '') || 0)) + 1).padStart(4, '0');
    save((A) => { A.push({ id, n, cls: f.cls, gst, pan, valid: f.valid, ph: f.ph.trim(), mail: f.mail.trim(), works: 0, rating: 3, status: 'Active' }); });
    setF(blank()); setShowAdd(false);
    toast(n + ' registered as ' + id);
  };

  const drill = (a) => setDrill({
    title: a.n + ' (' + a.id + ')', sub: `${a.cls} · GST ${a.gst} · PAN ${a.pan} · registration valid till ${a.valid}${a.ph ? ' · ' + a.ph : ''}${a.mail ? ' · ' + a.mail : ''}. Click a work to open it.`,
    cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Role' }, { h: 'Quoted %', n: true }],
    rows: [...new Set([...bidsOf(a), ...execOf(a)])].map((p) => { const b = p.tender && (p.tender.bids || []).find((x) => isAgencyBid(x, a)); return { c: [p.id, p.name, p.exec && p.exec.agency === a.n ? 'Agency (in execution)' : p.loa && isAgencyBid(lowestBid(p), a) ? 'L1 – awarded' : 'Bidder', b ? b.q + '%' : '—'], open: p.exec && p.exec.agency === a.n ? { v: 'embook', execSel: p.id } : { v: 'workflow', sel: p.id } }; }),
  });

  const shown = list.filter((a) => !q || (a.n + a.id + a.gst + a.cls).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <H1>Agencies</H1>
      <P className="sub">The list of registered contractors (agencies). Only agencies in this list can bid. Their GST, PAN and registration validity are checked before a bid is accepted and before the LOA.</P>
      <div className="kpis">
        <Kpi k="k5" icon="pipe" label="Registered agencies" value={list.length} small={list.filter((a) => statusOf(a)[0] === 'Active').length + ' active'} />
        <Kpi k="k1" icon="doc" label="Renewal due / expired" value={list.filter((a) => agencyExpired(a) || agencyRenewalDue(a)).length} small="Within 60 days or past validity" />
        <Kpi k="k4" icon="gavel" label="Bids received" value={ps.reduce((s, p) => s + ((p.tender && p.tender.bids) || []).length, 0)} small="Across all tenders" />
        <Kpi k="k2" icon="shield" label="Works awarded" value={ps.filter((p) => p.loa).length} small="LOA / Work Order issued" />
      </div>

      <Section className="card w">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0, padding: 0, border: 0 }}>Agency (contractor) master</H2>
          <Block className="row">
            <Inp type="search" placeholder="Search name, ID, GST…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} aria-label="Search agencies" />
            <Btn className="btn sm" onClick={() => downloadCSV([['ID', 'Agency', 'Class', 'GST', 'PAN', 'Registration valid till', 'Phone', 'Email', 'Rating', 'Status'], ...list.map((a) => [a.id, a.n, a.cls, a.gst, a.pan, a.valid, a.ph || '', a.mail || '', a.rating, statusOf(a)[0]])], 'agencies.csv')}>Export Excel (CSV)</Btn>
            <Btn className="btn sm a" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Close' : '+ Register agency'}</Btn>
          </Block>
        </Block>

        {showAdd && (
          <Block className="card" style={{ marginTop: 12, background: '#f7fafd' }}>
            <H3 style={{ marginTop: 0 }}>Register a new agency</H3>
            <div className="grid g2">
              <Field label="Agency name" req><Inp type="text" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} placeholder="M/s …" /></Field>
              <Field label="Class of registration" req><Select value={f.cls} onChange={(v) => setF({ ...f, cls: v })} options={CLASSES} /></Field>
              <Field label="GST no." req><Inp type="text" value={f.gst} onChange={(e) => setF({ ...f, gst: e.target.value.toUpperCase() })} maxLength={15} placeholder="36AAKFA1234B1Z5" /></Field>
              <Field label="PAN" req><Inp type="text" value={f.pan} onChange={(e) => setF({ ...f, pan: e.target.value.toUpperCase() })} maxLength={10} placeholder="AAKFA1234B" /></Field>
              <Field label="Registration valid till" req><Inp type="date" value={f.valid} onChange={(e) => setF({ ...f, valid: e.target.value })} /></Field>
              <Field label="Phone"><Inp type="tel" value={f.ph} onChange={(e) => setF({ ...f, ph: e.target.value })} /></Field>
              <Field label="Email"><Inp type="email" value={f.mail} onChange={(e) => setF({ ...f, mail: e.target.value })} /></Field>
            </div>
            {errs.length > 0 && (f.n || f.gst || f.pan) ? <Block className="note">Still needed: {errs.join('; ')}.</Block> : null}
            <Block className="row" style={{ marginTop: 10 }}>
              <Btn className="btn g" onClick={add}>Register agency</Btn>
              <Btn className="btn" onClick={() => { setF(blank()); setShowAdd(false); }}>Cancel</Btn>
            </Block>
          </Block>
        )}

        <div className="scroll" style={{ marginTop: 12 }}><Tbl>
          <THead><Tr><Th>ID</Th><Th>Agency</Th><Th>Class</Th><Th>GST no.</Th><Th>PAN</Th><Th>Valid till</Th><Th className="n">Bids</Th><Th className="n">Awarded</Th><Th className="n">In execution</Th><Th>Rating</Th><Th>Status</Th><Th>Actions</Th></Tr></THead>
          <TBody>{shown.map((a) => { const [st, cls] = statusOf(a); return (
            <Tr key={a.id} className="click" onClick={() => drill(a)}>
              <Td style={{ whiteSpace: 'nowrap' }}>{a.id}</Td><Td><b>{a.n}</b></Td><Td>{a.cls}</Td><Td>{a.gst}</Td><Td>{a.pan}</Td>
              <Td onClick={(e) => e.stopPropagation()}><Inp type="date" value={a.valid} onChange={(e) => { const v = e.target.value; if (v) { save((A) => { A.find((x) => x.id === a.id).valid = v; }); toast('Validity of ' + a.n + ' set to ' + v); } }} aria-label={'Valid till – ' + a.n} style={{ width: 150 }} /></Td>
              <Td className="n">{bidsOf(a).length}</Td><Td className="n">{wonOf(a).length}</Td><Td className="n">{execOf(a).length}</Td>
              <Td title={a.rating + ' of 5'}>{'★'.repeat(a.rating || 0)}{'☆'.repeat(5 - (a.rating || 0))}</Td>
              <Td><Tag className={'tag ' + cls}>{st}</Tag></Td>
              <Td onClick={(e) => e.stopPropagation()}>
                <Btn className="btn sm" onClick={() => { save((A) => { const x = A.find((y) => y.id === a.id); x.status = x.status === 'Suspended' ? 'Active' : 'Suspended'; }); toast(a.n + (a.status === 'Suspended' ? ' activated' : ' suspended – cannot bid')); }}>{a.status === 'Suspended' ? 'Activate' : 'Suspend'}</Btn>
              </Td>
            </Tr>
          ); })}</TBody>
        </Tbl></div>
        {!shown.length && <P className="small">No agency matches “{q}”.</P>}
        <P className="small" style={{ marginTop: 8 }}>Click a row to see the works the agency bid for or was awarded. Change the “Valid till” date to renew a registration. A suspended or expired agency cannot be added as a bidder. In the live system the master would be synced with the e-procurement portal registration.</P>
      </Section>
    </>
  );
}
