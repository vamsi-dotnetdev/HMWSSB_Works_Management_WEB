// Generated documents: Abstract, General Abstract, AS proceedings, BOQ, LOA / Work Order, Schedule A

import React, { useEffect, useRef } from 'react';
import hmLogo from '../assets/hmwssb-logo.png';
import { useStore } from '../state/store.jsx';
import { genAbs, sizeTxt, totalOf } from '../lib/estimate.js';
import { inr, rs, words, now } from '../lib/format.js';
import { lowestBid } from '../lib/workflow.js';
import { downloadWord, printEl } from '../lib/export.js';
import { billCalc } from '../lib/execution.js';
import { Dialog, DialogActions } from '@mui/material';
import { Btn } from './ui/index.jsx';
import { boqKey, pctText } from '../lib/tenderCalc.js';
function printScheduleA(el, id) {
  if (!el) return false;

  const w = window.open('', '_blank');

  if (!w) return false;

  const doc = w.document;

  doc.title =
    'Schedule A - ' + String(id).replaceAll('/', '-');

  const style = doc.createElement('style');

  style.textContent = `
    @page {
      size: A4 landscape;
      margin: 12mm;
    }

    body {
      margin: 0;
      color: #142b42;
      font: 11pt/1.45 Arial, sans-serif;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }

    /* Board heading */

    .dh {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin-bottom: 4px;
    }

    .dh img {
      height: 40px;
    }

    /* Circle, division and section */

    .small {
      font-size: 10pt;
      color: #536170;
    }

    /* Schedule A heading */

    h2 {
      text-align: center;
      color: #154681;
      font-size: 14pt;
      margin: 6px 0 16px;
    }

    /* Work and proposal details */

    p {
      overflow-wrap: anywhere;
    }

    /* Table layout */

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5pt;
    }

    thead {
      display: table-header-group;
    }

    /* Prevent rows from splitting across pages */

    tr,
    .stamp {
      break-inside: avoid;
    }

    tr:has(+ .tot) {
      break-after: avoid;
    }

    th,
    td {
      border: 1px solid #cad6e1;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }

    /* Table header */

    th {
      background: #edf6ff;
    }

    /* Description column */

    td:nth-child(2) {
      width: 52%;
      overflow-wrap: anywhere;
    }

    /* Quantity, rate and amount */

    .n {
      text-align: right;
      white-space: nowrap;
    }

    /* Total row */

    .tot td {
      background: #eaf3ff;
      color: #154681;
      font-weight: bold;
    }

    /* Signature stamp */

    .stamp {
      display: inline-block;
      color: #187647;
      border: 2px solid currentColor;
      padding: 6px 10px;
      border-radius: 8px;
      font: bold 9.5pt Arial, sans-serif;
    }
  `;

  doc.head.append(style);

  // Copy the existing Schedule A document.
  const copy = el.cloneNode(true);

  // Use the existing HMWSSB logo.
  copy.querySelector('img').src = hmLogo;

  doc.body.append(copy);

  // Wait for the logo before opening the print dialog.
  const print = () => {
    w.focus();
    w.print();
  };

  copy.querySelector('img')
    .decode()
    .then(print, print);

  return true;
}
function ItemTable({ g, f = 1 }) {
  return (
    <div className="scroll"><table>
      <thead><tr><th>Sl.</th><th>Description</th><th className="n">Qty</th><th>Unit</th><th className="n">Rate (₹)</th><th className="n">Amount (₹)</th></tr></thead>
      <tbody>
        {g.rows.map((r, i) => (
          <tr key={i}><td>{i + 1}</td><td>{r.it.n}{sizeTxt(r.it, r) ? ' – ' + sizeTxt(r.it, r) : ''}</td><td className="n">{inr(r.q)}</td><td>{r.it.u}</td><td className="n">{inr(r.rate * f)}</td><td className="n">{inr(r.amt * f)}</td></tr>
        ))}
        <tr className="tot"><td></td><td>Total</td><td></td><td></td><td></td><td className="n">{inr(g.part1 * f)}</td></tr>
      </tbody>
    </table></div>
  );
}

function Doc({ kind, p, bill }) {
  const g = genAbs(p);
  const head = (
    <>
      <div className="dh"><img src={hmLogo} alt="" /><b>HYDERABAD METROPOLITAN WATER SUPPLY &amp; SEWERAGE BOARD</b></div>
      <p style={{ textAlign: 'center', margin: '0 0 6px' }} className="small">{p.circle} · {p.division} · {p.section}</p>
    </>
  );
  const nm = <p><b>Name of work:</b> {p.name}<br /><b>Proposal ID:</b> {p.id} · SoR {p.sor} · Monthly rates {p.month}</p>;
    // signature of the officer who signed this document, with the date of signing
  const signStep = { abstract: 0, ga: 0, as: 9, boq: 11, loa: 12, sa: 13 }[kind];
  const sh = signStep == null ? null : (p.hist || []).filter((h) => h.s === signStep && !/Returned|Rejected|Withdrawn/.test(h.act)).pop();
  const signed = (who) => (
    <div style={{ textAlign: 'right', marginTop: 18 }}>
      {sh && sh.sig && <div><img src={sh.sig.img} alt={'Signature of ' + sh.sig.name} style={{ height: 56, maxWidth: 200 }} /><br /><b>{sh.sig.name}</b></div>}
      <span className="stamp">✔ {sh && sh.sig ? 'Signed' : 'Digitally signed'} – {who} · {sh ? sh.at : now()}</span>
    </div>
  );
  const l1 = lowestBid(p);

  if (kind === 'abstract') return <div className="doc">{head}<h2>Abstract Estimate</h2>{nm}<ItemTable g={g} />{signed('Manager (Engg)')}</div>;
    if (kind === 'boq') return <div className="doc">{head}<h2>Bill of Quantities</h2>{nm}<p>Generated from the technically sanctioned estimate {p.tsNo || ''}.</p><ItemTable g={g} />
    <p className="small"><b>Key:</b> {[...boqKey(g.rows).terms, ...boqKey(g.rows).units].map(([k, v]) => k + ' = ' + v).join('; ')}.</p>{signed('Tender calling authority')}</div>;
  if (kind === 'ga') return (
    <div className="doc">{head}<h2>General Abstract</h2>{nm}
      <table><tbody>
        <tr><td>Part I – cost of works</td><td className="n">{inr(g.part1)}</td></tr>
        {g.add.map((x) => <tr key={x.k}><td>{x.n} @ {x.p}%</td><td className="n">{inr(x.a)}</td></tr>)}
        <tr><td>Seigniorage charges</td><td className="n">{inr(g.sg.total)}</td></tr>
        {g.ls.filter((x) => x.a).map((x, i) => <tr key={i}><td>{x.n}</td><td className="n">{inr(x.a)}</td></tr>)}
        <tr><td>Rounding off</td><td className="n">{inr(g.round)}</td></tr>
        <tr className="tot"><td>Grand total</td><td className="n">{inr(g.total)}</td></tr>
      </tbody></table>
      <p>(Rupees {words(g.total)} only)</p>{signed('Manager (Engg)')}
    </div>);
  if (kind === 'as') return (
    <div className="doc">{head}<h2>Proceedings of the Director (Engg) – Administrative Sanction</h2><p><b>{p.asNo}</b></p>{nm}
      <p>Administrative Sanction is hereby accorded for the above work for an amount of <b>{rs(g.total)}</b> (Rupees {words(g.total)} only), chargeable to the budget head noted under FCN {p.fcn || ''}.</p>{signed('Director (Engg)')}
    </div>);
  if (kind === 'loa') return (
    <div className="doc">{head}<h2>{p.loa && p.loa.startsWith('WO') ? 'Work Order' : 'Letter of Acceptance'}</h2><p><b>{p.loa || ''}</b></p><p>To: {l1.n}</p>{nm}
      <p>Your tender at {pctText(l1.q).replace('At par', 'par with')} the estimated contract value is accepted for {rs(g.part1 * (1 + l1.q / 100))}. You are requested to furnish the performance security and conclude the agreement within 7 days.</p>
      {signed(totalOf(p) > 1e6 ? 'Director (Engg)' : 'Tender calling authority')}
    </div>);
  if (kind === 'cc' && p.exec) {
    const b = p.exec.bills.find((x) => x.no === bill) || p.exec.bills[0];
    const c = billCalc(p, b.ids, b.final);
    return (
      <div className="doc">{head}<h2>CC Form – {b.final ? 'Final bill' : 'Running account (part) bill'}: {b.no}</h2>{nm}
        <p><b>Agreement:</b> {p.agr ? p.agr.no : ''} · <b>Agency:</b> {p.exec.agency} · <b>e-MBook:</b> {p.exec.emb ? p.exec.emb.id : ''}</p>
        <table><tbody>
          <tr><td>1. Value of work done in this bill (Schedule A rates, accepted tender {p.exec.pct}%)</td><td className="n">{inr(c.value)}</td></tr>
          <tr><td>2. GST @ 18% (reimbursable)</td><td className="n">{inr(c.gst)}</td></tr>
          <tr className="tot"><td>3. Gross amount of bill</td><td className="n">{inr(c.gross)}</td></tr>
          {c.ded.map((d, i) => <tr key={d.k}><td>{4 + i}. Deduct {d.n}</td><td className="n">{inr(d.a)}</td></tr>)}
          <tr className="tot"><td>Net amount payable</td><td className="n">{inr(c.net)}</td></tr>
        </tbody></table>
        <p>(Rupees {words(c.net)} only)</p>
        <p className="small">Certified that the measurements were recorded in the e-MBook, checked by the DGM (100%), test-checked by the GM and super-checked by the CGM at random, and that QC and SPT safety compliance are in order.</p>
        {signed('Manager (Engg) · DGM (Engg)')}
      </div>);
  }
  if (kind === 'sa') return <div className="doc">{head}<h2>Schedule A</h2>{nm}<p>Rates are BOQ rates at the accepted tender percentage: {pctText(l1.q)}.</p><ItemTable g={g} f={1 + l1.q / 100} />{signed('Tender calling authority')}</div>;
  return null;
}

export default function DocModal() {
  const { S, modal, setModal, toast } = useStore();
  const box = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') setModal(null); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [setModal]);
  if (!modal) return null;
  const p = modal.pid === 'DRAFT' ? S.draft : S.proposals.find((x) => x.id === modal.pid);
  if (!p) return null;
  const copy = () => {
    const t = box.current && box.current.querySelector('.doc');
    if (t && navigator.clipboard) navigator.clipboard.writeText(t.innerText).then(() => toast('Copied'), () => toast('Copy not allowed here'));
  };
  return (
    // MUI Dialog. The document inside (<Doc/>) is kept as plain HTML on purpose: it is what gets printed,
    // saved as PDF or downloaded as Word, and those copies cannot carry MUI's styles.
    <Dialog open onClose={() => setModal(null)} className="modal" maxWidth="lg" fullWidth PaperProps={{ className: 'box' }}>
      <div ref={box}>
        <Doc kind={modal.kind} p={p} bill={modal.bill} />
        <DialogActions sx={{ px: 0, pt: 2 }}>
          <Btn className="btn" onClick={() => downloadWord(box.current.querySelector('.doc'), modal.kind + '-' + p.id.replace(/\W+/g, '-') + '.doc')}>Download Word</Btn>
          <Btn
  className="btn"
  onClick={() => {
    const el = box.current.querySelector('.doc');

    const ok =
      modal.kind === 'sa'
        ? printScheduleA(el, p.id)
        : printEl(el);

    if (!ok) {
      toast('Allow pop-ups to print this document');
    }
  }}
>
  Print / save as PDF
</Btn>
          <Btn className="btn" data-act="copydoc" onClick={copy}>Copy text</Btn>
          <Btn className="btn p" data-act="close" onClick={() => setModal(null)}>Close</Btn>
        </DialogActions>
      </div>
    </Dialog>
  );
}
