// BOQ & Tenders (step 11): works whose estimate is frozen by TS. The BOQ is generated from the
// sanctioned estimate; the GM publishes the tender (template, notice no., e-procurement ref., dates)
// in Approvals & Sanctions. This page is the register of all BOQs and tenders.

import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi } from '../../components/common.jsx';
import { genAbs, sizeTxt } from '../../lib/estimate.js';
import { downloadCSV } from '../../lib/export.js';
import { inr, rs, amt } from '../../lib/format.js';
import { tenderWorks, tenderStage, daysTo, stepDate, whoHolds } from '../../lib/tender.js';
import { Block, Btn, H1, H2, Lnk, P, Section, TBody, TFoot, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';

const itemName = (r) => (r.it ? r.it.n : r.item) + (r.it && sizeTxt(r.it, r) ? ' – ' + sizeTxt(r.it, r) : '');

export function boqCSV(p) {
  const g = genAbs(p);
  downloadCSV([
    ['Bill of Quantities'], ['Name of work', p.name], ['Proposal', p.id], ['AS', p.asNo || ''], ['TS', p.tsNo || ''], [],
    ['S.No', 'SoR code', 'Description', 'Unit', 'Quantity', 'Rate (Rs)', 'Amount (Rs)'],
    ...g.rows.map((r, i) => [i + 1, r.item, itemName(r), r.it ? r.it.u : '', r.q, r.rate, r.amt]),
    [], ['', '', 'Estimated contract value (Part I)', '', '', '', g.part1],
  ], 'BOQ-' + p.id.replace(/\W+/g, '-') + '.csv');
}

export default function Tenders({ go }) {
  const { S, update, setModal } = useStore();
  const list = tenderWorks(S);
  // the work chosen here stays chosen on the other Tendering pages (BOQ → Bids → Agreements)
  const sel = S.tSel;
  const setSel = (id) => update((s) => { s.tSel = id; });
  const p = list.find((x) => x.id === sel) || list[0];
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };
  const pubd = list.filter((x) => x.tender);

  return (
    <>
      <H1>BOQ &amp; Tenders</H1>
      <P className="sub">After Technical Sanction the estimate is frozen and the Bill of Quantities (BOQ) is made from it automatically. The GM checks the BOQ, picks the tender template and publishes the tender. Here you see every BOQ and tender in one place.</P>
      <div className="kpis">
        <Kpi k="k3" icon="pen" label="BOQ ready – tender not yet called" value={list.filter((x) => x.step === 11).length} small="Waiting for the GM" />
        <Kpi k="k4" icon="gavel" label="Tenders published" value={pubd.length} small={amt(pubd.reduce((s, x) => s + genAbs(x).part1, 0)) + ' ECV'} />
        <Kpi k="k1" icon="doc" label="Bids due in 7 days" value={pubd.filter((x) => { const d = daysTo(x.tender.due); return x.step === 12 && d !== null && d >= 0 && d <= 7; }).length} small="Bid due date from the notice" />
      </div>

      {!list.length ? (
        <Block className="card"><Block className="note i" style={{ margin: 0 }}>No work has reached Technical Sanction yet. A BOQ appears here once the GM / CGM accords TS in <Lnk href="#workflow">Approvals &amp; Sanctions</Lnk> (steps 1–10 of the approval chain).</Block></Block>
      ) : (
        <>
          <Section className="card w">
            <H2>Tender register</H2>
            <div className="scroll"><Tbl>
              <THead><Tr><Th>Proposal</Th><Th>Name of work</Th><Th>TS no.</Th><Th className="n">BOQ items</Th><Th className="n">ECV (Part I)</Th><Th>Tender notice</Th><Th>Published</Th><Th>Bids due</Th><Th>Stage</Th></Tr></THead>
              <TBody>{list.map((x) => { const g = genAbs(x); const st = tenderStage(x); const t = x.tender || {}; const d = daysTo(t.due); return (
                <Tr key={x.id} className={'click' + (p && p.id === x.id ? ' on' : '')} onClick={() => setSel(x.id)} style={p && p.id === x.id ? { background: '#eef5fd' } : undefined}>
                  <Td><b>{x.id}</b></Td><Td>{x.name}</Td><Td>{x.tsNo || '—'}</Td><Td className="n">{g.rows.length}</Td><Td className="n">{rs(g.part1)}</Td>
                  <Td>{t.notice || '—'}{t.eproc ? <><br /><span className="small">{t.eproc}</span></> : null}</Td>
                  <Td>{t.pub || '—'}</Td>
                  <Td>{t.due || '—'}{x.step === 12 && d !== null ? <> <Tag className={'tag ' + (d < 0 ? 'ok' : d <= 7 ? 'warn' : 'mute')}>{d < 0 ? 'Closed' : d === 0 ? 'Today' : d + ' days'}</Tag></> : null}</Td>
                  <Td><Tag className={'tag ' + st.cls}>{st.t}</Tag></Td>
                </Tr>
              ); })}</TBody>
            </Tbl></div>
            <Block className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <Btn className="btn sm" onClick={() => downloadCSV([['Proposal', 'Name of work', 'TS no.', 'BOQ items', 'ECV (Rs)', 'Tender notice', 'e-procurement ref.', 'Template', 'Published', 'Bids due', 'Stage'],
                ...list.map((x) => { const t = x.tender || {}; const g = genAbs(x); return [x.id, x.name, x.tsNo || '', g.rows.length, g.part1, t.notice || '', t.eproc || '', t.tpl || '', t.pub || '', t.due || '', tenderStage(x).t]; })], 'tender-register.csv')}>Export Excel (CSV)</Btn>
            </Block>
          </Section>

          {p && <TenderDetail p={p} open={open} setModal={setModal} />}
        </>
      )}
    </>
  );
}

function TenderDetail({ p, open, setModal }) {
  const { S, update } = useStore();
  const g = genAbs(p);
  const t = p.tender;
  const holder = whoHolds(p);
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', marginTop: 14 }}>
      <Section className="card w">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0, padding: 0, border: 0 }}>BOQ – {p.id}</H2>
          <Block className="row">
            <Btn className="btn sm" onClick={() => setModal({ kind: 'boq', pid: p.id })}>Preview / print BOQ</Btn>
            <Btn className="btn sm" onClick={() => boqCSV(p)}>Download BOQ (Excel CSV)</Btn>
          </Block>
        </Block>
        <P className="small" style={{ marginTop: 6 }}>{p.name} · made from TS {p.tsNo || ''}{stepDate(p, 10) ? ' dated ' + stepDate(p, 10) : ''}. Quantities and rates are locked – any change needs a revised estimate.</P>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>#</Th><Th>Description</Th><Th>Unit</Th><Th className="n">Quantity</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>{g.rows.map((r, i) => (
            <Tr key={i}><Td>{i + 1}</Td><Td>{itemName(r)} <span className="small">{r.item}</span></Td><Td>{r.it ? r.it.u : ''}</Td><Td className="n">{inr(r.q, 3)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.amt)}</Td></Tr>
          ))}</TBody>
          <TFoot><Tr><Th colSpan={5}>Estimated contract value (Part I)</Th><Th className="n">{inr(g.part1)}</Th></Tr></TFoot>
        </Tbl></div>
      </Section>

      <Section className="card w">
        <H2>Tender</H2>
        {t ? (
          <>
            <Tbl><TBody>
              <Tr><Th>Template</Th><Td>{t.tpl}</Td></Tr>
              <Tr><Th>Notice no.</Th><Td>{t.notice}</Td></Tr>
              <Tr><Th>e-procurement ref.</Th><Td>{t.eproc || '—'}</Td></Tr>
              <Tr><Th>Published</Th><Td>{t.pub || '—'}</Td></Tr>
              <Tr><Th>Bids due</Th><Td>{t.due || '—'}</Td></Tr>
              <Tr><Th>Bidders</Th><Td>{(t.bids || []).length}</Td></Tr>
            </TBody></Tbl>
            {t.doc && (
              <Accordion disableGutters variant="outlined" sx={{ mt: 1.25 }}>
                <AccordionSummary expandIcon={<span aria-hidden="true">▾</span>}>Tender document text</AccordionSummary>
                <AccordionDetails><pre style={{ whiteSpace: 'pre-wrap', fontSize: 12.5, margin: 0 }}>{t.doc}</pre></AccordionDetails>
              </Accordion>
            )}
            <Block className="row" style={{ marginTop: 10 }}>
              <Lnk className="btn sm a" href="#bids" onClick={() => update((s) => { s.tSel = p.id; })}>Bids &amp; LOA →</Lnk>
              <Btn className="btn sm" onClick={() => open(p.id)}>Approval trail</Btn>
            </Block>
          </>
        ) : (
          <>
            <Block className="note">Tender not yet called. The <b>{holder}</b> reviews this BOQ, chooses the tender template (auto-picked by value), fills the notice no., e-procurement reference and dates, and publishes it.</Block>
            <Btn className="btn a" onClick={() => open(p.id)}>{S.role === holder ? 'Publish tender' : 'Open in Approvals'} →</Btn>
          </>
        )}
      </Section>
    </div>
  );
}
