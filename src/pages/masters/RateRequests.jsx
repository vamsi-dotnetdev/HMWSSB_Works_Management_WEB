// New data item / Observed Data / Quotation rate requests, approved by ENC and published to all estimates

import React, { useState } from 'react';
import { details } from '../../components/Drill.jsx';
import { registerRequests } from '../../lib/catalogue.js';
import { useStore } from '../../state/store.jsx';
import { Field, Select } from '../../components/common.jsx';
import { RQ_CHAIN } from '../../lib/constants.js';
import { addItem } from '../../lib/estimate.js';
import { inr, now } from '../../lib/format.js';
import { Block, Btn, H1, H2, H3, Inp, Lbl, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';

const q0 = () => ({ v: '', g: '', a: '', cert: '' });
const blank = () => ({ kind: 'Quotation rate', item: '', unit: 'Each', rate: '', opened: false, od: { src: '', mat: '', tr: '', hd: '', ct: '3' }, quotes: [q0(), q0(), q0()] });
// OD template (tender 2.1.1.5): material source, transportation, on-site handling and contingencies
const odRate = (o) => Math.round(((+o.mat || 0) + (+o.tr || 0) + (+o.hd || 0)) * (1 + (+o.ct || 0) / 100) * 100) / 100;
// Vendor selection guidelines for remote / specialised works (tender 2.1.1.6) – draft, to be finalised with HMWSSB
const GUIDE = [
  'Vendors must hold valid GST registration; the GSTIN is verified on the GST portal before the quotation is accepted.',
  'Experience certificates for supply / execution of similar items in the last 3 years are attached for every vendor.',
  'For remote locations, include delivery to site in the quoted rate and prefer vendors with a depot within the conveyance lead.',
  'For specialised items, prefer the manufacturer or its authorised dealer, with the authorisation letter attached.',
  'Quotations are received in sealed covers, opened by the GM (Level 3) and the comparative statement is signed on opening.',
];

export default function RateRequests() {
  const { S, update, toast, setDrill } = useStore();
  const [f, setF] = useState(blank);
  const isQ = f.kind === 'Quotation rate';
  const isOD = f.kind === 'Observed Data';
  const validQ = f.quotes.filter((q) => q.v.trim() && q.g.trim() && +q.a > 0 && q.cert).sort((a, b) => a.a - b.a);
  const l1 = validQ[0];
  const rate = isOD ? odRate(f.od) : +f.rate;
  const ok = f.item.trim() && (isQ ? validQ.length >= 3 && f.opened : isOD ? f.od.src.trim() && rate > 0 : rate > 0);
  const setOD = (k, v) => setF({ ...f, od: { ...f.od, [k]: v } });
  const setQ = (i, k, v) => setF({ ...f, quotes: f.quotes.map((q, j) => (j === i ? { ...q, [k]: v } : q)) });
  // drill-down: full record of a request (quotations, OD template, approval stage)
  const reqDrill = (r) => setDrill(r.quotes && r.quotes.length ? { title: r.id + ' – ' + r.item, sub: `${r.kind} · ₹${inr(r.rate)} per ${r.unit} · by ${r.by} on ${r.at} · ${r.step < 6 ? 'with ' + RQ_CHAIN[r.step] : 'published in Master Data'}. Comparative statement of the sealed quotations:`,
    cols: [{ h: 'Rank' }, { h: 'Vendor' }, { h: 'GST no.' }, { h: 'Experience certificate' }, { h: 'Rate (₹)', n: true }], rows: r.quotes.map((q, i) => ({ c: ['L' + (i + 1), q.v, q.g, q.cert || '—', inr(q.a)] })) }
    : details(r.id + ' – ' + r.item, [['Type', r.kind], ['Item', r.item], ['Unit', r.unit], ['Rate', '₹' + inr(r.rate)], ['Raised by', r.by + ' on ' + r.at], ['Stage', r.step < 6 ? 'With ' + RQ_CHAIN[r.step] : 'Published in Master Data'],
      ...(r.od ? [['Material source', r.od.src], ['Material cost', '₹' + inr(+r.od.mat || 0)], ['Transportation', '₹' + inr(+r.od.tr || 0)], ['On-site handling', '₹' + inr(+r.od.hd || 0)], ['Contingencies', (r.od.ct || 0) + '%']] : [])]));

  const submit = () => {
    const pre = { Q: 'QT', O: 'OD', N: 'ND' }[f.kind[0]];
    update((s) => { s.requests.unshift({ id: pre + '/2026-27/0' + (20 + s.requests.length), kind: f.kind, item: f.item, unit: f.unit, rate: isQ ? +l1.a : rate, by: s.role, at: now(), step: 1, quotes: isQ ? validQ : undefined, od: isOD ? f.od : undefined }); });
    setF(blank());
    toast('Request submitted to DGM');
  };
  const forward = (r) => {
    const item = r.step + 1 === 6 ? { id: 'x' + r.id.replace(/\W/g, ''), g: 'Approved OD / quotation rates', n: r.item, u: r.unit, sl: 'Item', s: [{ s: '—', r: r.rate }], src: r.kind + ' ' + r.id + ' (ENC approved)', note: '', min: {} } : null;
    update((s) => {
      const x = s.requests.find((y) => y.id === r.id); x.step++;
      if (x.step === 6) x.approvedOn = now(); // date of ENC approval = the Master Data version it belongs to
      if (item) { s.extra = s.extra || []; s.extra.push(item); }
    });
    if (r.est) registerRequests([{ ...r, step: r.step + 1 }]); // the estimate that raised it sees the new status
    if (item) { addItem(item); toast('Approved by ENC – now available in every estimate' + (r.est ? '; ' + (r.est === 'DRAFT' ? 'the draft estimate' : r.est) + ' can now be submitted' : '')); }
  };

  return (
    <>
      <H1>New Data / OD / Quotations</H1>
      <P className="sub">New data items and Observed Data are raised by the Manager (Level 1); quotation rates by the GM (Level 3) with at least three sealed quotations. All are approved by the ENC (Level 6) and then become available to every engineer.</P>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.2fr)' }}>
        <Section className="card">
          <H2>New request</H2>
          <div className="grid">
            <Field label="Request type"><Select value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={['New data item', 'Observed Data', 'Quotation rate']} /></Field>
            <Field label="Item description" req><Inp type="text" id="rfItem" value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} placeholder="e.g. Electro-fusion tee 160 mm OD" /></Field>
            <div className="grid g2">
              <Field label="Unit"><Select value={f.unit} onChange={(v) => setF({ ...f, unit: v })} options={['Each', 'Rmt', 'Cum', 'Sqm', 'Kg']} /></Field>
              {!isQ && !isOD && <Field label="Rate from analysis (₹)" req><Inp type="number" value={f.rate} onChange={(e) => setF({ ...f, rate: e.target.value })} /></Field>}
            </div>
            {isOD && (
              <>
                <H3>Observed Data template</H3>
                <Field label="Material source (quarry / depot / manufacturer)" req><Inp type="text" value={f.od.src} onChange={(e) => setOD('src', e.target.value)} placeholder="e.g. Manufacturer depot, Cherlapally" /></Field>
                <div className="grid g2">
                  <Field label="Material cost at source (₹)" req><Inp type="number" value={f.od.mat} onChange={(e) => setOD('mat', e.target.value)} /></Field>
                  <Field label="Transportation cost (₹)"><Inp type="number" value={f.od.tr} onChange={(e) => setOD('tr', e.target.value)} /></Field>
                  <Field label="On-site handling cost (₹)"><Inp type="number" value={f.od.hd} onChange={(e) => setOD('hd', e.target.value)} /></Field>
                  <Field label="Contingencies (%)"><Inp type="number" value={f.od.ct} onChange={(e) => setOD('ct', e.target.value)} /></Field>
                </div>
                <Block className="note i">Observed rate = (material + transportation + handling) × (1 + contingencies) = <b>₹{inr(rate)}</b> per {f.unit}</Block>
              </>
            )}
            {isQ && (
              <>
                <H3>Sealed quotations (minimum 3)</H3>
                <div className="scroll"><Tbl>
                  <THead><Tr><Th>Vendor</Th><Th>GST no.</Th><Th>Experience certificate</Th><Th className="n">Rate (₹)</Th></Tr></THead>
                  <TBody>{f.quotes.map((q, i) => (
                    <Tr key={i}>
                      <Td><Inp type="text" data-q={i} data-k="v" value={q.v} onChange={(e) => setQ(i, 'v', e.target.value)} /></Td>
                      <Td><Inp type="text" data-q={i} data-k="g" value={q.g} onChange={(e) => setQ(i, 'g', e.target.value)} /></Td>
                      <Td><label className="btn sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap', maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis' }} title={q.cert || 'Attach'}>{q.cert ? '✓ ' + q.cert : 'Attach'}<Inp type="file" style={{ display: 'none' }} aria-label="Experience certificate" onChange={(e) => { if (e.target.files.length) setQ(i, 'cert', e.target.files[0].name); e.target.value = ''; }} /></label></Td>
                      <Td><Inp type="number" data-q={i} data-k="a" value={q.a} onChange={(e) => setQ(i, 'a', e.target.value)} style={{ width: 110, textAlign: 'right' }} /></Td>
                    </Tr>
                  ))}</TBody>
                </Tbl></div>
                <Btn className="btn sm" onClick={() => setF({ ...f, quotes: [...f.quotes, q0()] })}>+ Quotation</Btn>
                {validQ.length > 0 && (
                  <>
                    <H3>Comparative statement</H3>
                    <Tbl>
                      <THead><Tr><Th>Rank</Th><Th>Vendor</Th><Th>GST no.</Th><Th>Verification</Th><Th className="n">Rate (₹)</Th><Th className="n">Over L1</Th></Tr></THead>
                      <TBody>{validQ.map((q, i) => <Tr key={i}><Td><b>L{i + 1}</b></Td><Td>{q.v}</Td><Td>{q.g}</Td><Td><Tag className="tag ok">GST · experience</Tag></Td><Td className="n">{inr(q.a)}</Td><Td className="n">{i ? '+' + inr(((q.a - l1.a) / l1.a) * 100) + '%' : '—'}</Td></Tr>)}</TBody>
                    </Tbl>
                    <P className="small">Proposed rate: <b>₹{inr(l1.a)}</b> (L1).</P>
                  </>
                )}
                {validQ.length < 3 && <Block className="note">At least three complete quotations (vendor, GST no., experience certificate, rate) are needed before submission.</Block>}
                <Lbl className="chk"><Inp type="checkbox" checked={f.opened} onChange={(e) => setF({ ...f, opened: e.target.checked })} /><span>Quotations received in sealed covers and opened by the GM (Level 3)</span></Lbl>
                <Accordion disableGutters variant="outlined">
                  <AccordionSummary expandIcon={<span aria-hidden="true">▾</span>}><b>Guidelines for selecting vendors in remote or specialised works</b></AccordionSummary>
                  <AccordionDetails>
                    <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>{GUIDE.map((g) => <li key={g}>{g}</li>)}</ol>
                    <P className="small" style={{ marginBottom: 0 }}>Draft – to be finalised with HMWSSB.</P>
                  </AccordionDetails>
                </Accordion>
              </>
            )}
            <Btn className="btn a" data-act="rfSubmit" disabled={!ok} onClick={submit}>Submit through proper channel</Btn>
          </div>
        </Section>
        <Section className="card w">
          <H2>Requests in progress</H2>
          {S.requests.map((r) => (
            <div key={r.id} className="drillable" title="Click for the details of this request" onClick={(ev) => { if (!ev.target.closest('button')) reqDrill(r); }} style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
              <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div><b>{r.id}</b> <Tag className="tag">{r.kind}</Tag>{r.est && <> <Tag className="tag warn">Raised from estimate {r.est === 'DRAFT' ? '(draft)' : r.est}</Tag></>}<br />{r.item} · ₹{inr(r.rate)} per {r.unit}</div>
                {r.step < 6 ? <Btn className="btn sm g" onClick={() => forward(r)}>{r.step === 5 ? 'Approve as ENC' : 'Forward'}</Btn> : <Tag className="tag ok">Published</Tag>}
              </Block>
              <Block className="row small" style={{ gap: 4, marginTop: 6 }}>
                {RQ_CHAIN.map((c, i) => <Tag key={c} className={'tag ' + (i < r.step ? 'ok' : i === r.step ? 'acc' : 'mute')}>{c}</Tag>)}
              </Block>
            </div>
          ))}
        </Section>
      </div>
    </>
  );
}
