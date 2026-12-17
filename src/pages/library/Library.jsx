// Technical Library: documents and tender templates uploaded by the Administrator.
// Click a row to open it. In the system the actual PDF / Word file opens; in the demo a summary sheet opens.

import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { downloadWord, printEl } from '../../lib/export.js';
import { Block, Btn, H1, H2, Lnk, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
import { Dialog } from '@mui/material';

// [title, category, effective date, what it contains, where it is used in the system (page key, label)]
const DOCUMENTS = [
  ['Schedule of Rates 2025-26 – all engineering departments', 'SoR', '2025-04-01', 'Item-wise rates of all engineering departments for 2025-26, with preamble and notes.', ['rates', 'Open Rate Masters']],
  ['Analysis of rates as per CSSR 2025-26, July 2025 (HMWSSB limits)', 'Master Data', '2025-08-30', 'Rate analysis (labour, material, machinery) for HMWSSB items, July 2025 monthly rates.', ['analysis', 'Open Rate Analysis']],
  ['Public Health SoR 2025-26 – items and preamble', 'SoR', '2025-04-01', 'Public Health items: DI / HDPE / PVC pipes, specials, valves, laying and jointing, with size-wise (mm) rates.', ['rates', 'Open Rate Masters']],
  ['Revised Standard Data – Public Health, Buildings, Roads & Bridges, Electrical', 'Standard Data', '2025-04-01', 'Standard data used to derive rates for new items, with amendments.', ['requests', 'Request a new data item']],
  ['Monthly rates – cement, steel and PH items, July 2025 (BOCE)', 'Monthly rates', '2025-07-01', 'Monthly market rates published by BOCE. Used for estimates and for price adjustment.', ['rates', 'Open Rate Masters']],
  ['G.O.Ms.No.14 Industries & Commerce (Mines.I) – seigniorage fee', 'G.O.', '—', 'Seigniorage fee on minor minerals: metal ₹117, sand ₹141, gravel ₹39 per cum, plus SMET 30%, DMET 2%.', ['estimate', 'Open an estimate']],
  ['Area allowances & extra percentages – common preamble', 'SoR', '2025-04-01', 'Extra percentages for area, height, depth and working conditions.', ['rates', 'Open Rate Masters']],
  ['HMWSSB proceedings – delegation of powers for TS', 'Proceedings', 'to be uploaded', 'Value limits for Technical Sanction by GM / CGM / Director. To be uploaded by the Administrator.', null],
];

// [work type, basis, value band]
const TEMPLATES = [
  ['Civil', 'Percentage', '≤ ₹50 lakh'], ['Civil', 'Percentage', '> ₹50 lakh'], ['Civil', 'Services', '≤ ₹50 lakh'], ['Civil', 'Services', '> ₹50 lakh'],
  ['Electrical', 'Percentage', '≤ ₹50 lakh'], ['Electrical', 'Percentage', '> ₹50 lakh'], ['IT', 'Services', 'Any'], ['Stores', 'Commission', 'Any'],
];
const TPL_SECTIONS = ['Notice inviting tender (NIT)', 'Instructions to tenderers', 'Eligibility and qualification criteria', 'Bill of Quantities (from the TS estimate)', 'General and special conditions of contract', 'EMD 1% · FSD 2.5% · defect liability 24 months', 'Price adjustment clause (works ≥ ₹50 lakh and ≥ 18 months)', 'Forms: bid, agreement, bank guarantee'];

function Viewer({ doc, onClose, go }) {
  const { toast } = useStore();
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  const name = doc.title.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 50);
  return (
    // MUI Dialog showing one library document
    <Dialog open onClose={onClose} className="modal" maxWidth="md" fullWidth PaperProps={{ className: 'box', 'aria-label': doc.title }}>
        <div ref={ref} className="doc">
          <H2 style={{ marginTop: 0 }}>{doc.title}</H2>
          <P><Tag className="tag">{doc.cat}</Tag> · Effective: {doc.date} · Uploaded by: Administrator</P>
          <P>{doc.text}</P>
          {doc.sections && <ol>{doc.sections.map((x) => <li key={x}>{x}</li>)}</ol>}
        </div>
        <Block className="row" style={{ marginTop: 14, gap: 8, flexWrap: 'wrap' }}>
          {doc.link && <Btn className="btn p" onClick={() => { onClose(); go(doc.link[0]); }}>{doc.link[1]}</Btn>}
          <Btn className="btn" disabled={doc.missing} onClick={() => toast(downloadWord(ref.current, name + '.doc') ? 'Downloaded' : 'Download blocked by the browser')}>Download</Btn>
          <Btn className="btn" disabled={doc.missing} onClick={() => { if (!printEl(ref.current)) toast('Allow pop-ups to print'); }}>Print</Btn>
          <Btn className="btn" onClick={onClose}>Close</Btn>
        </Block>
    </Dialog>
  );
}

export default function Library({ go }) {
  const [open, setOpen] = useState(null);
  const key = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const openDoc = (d) => setOpen({ title: d[0], cat: d[1], date: d[2], text: d[3], link: d[4], missing: d[2] === 'to be uploaded' });
  const openTpl = (t) => setOpen({ title: `Tender template – ${t[0]} works, ${t[1]} basis (${t[2]})`, cat: 'Tender template', date: '2025-04-01', text: 'Selected automatically from the work type and estimate value, then filled with the work details and edited for each tender. Contents:', sections: TPL_SECTIONS, link: ['workflow', 'Open Approvals & Sanctions'] });
  return (
    <>
      <H1>Technical Library</H1>
      <P className="sub">SoRs, monthly rates, Revised Standard Data with amendments, monthly Master Data, Government Orders and HMWSSB proceedings – uploaded by the Administrator, available to all engineers. Click a row to open it.</P>
      <div className="grid g2">
        <Section className="card w"><H2>Documents</H2>
          {/* .scroll: on narrow phones the table scrolls inside the card instead of widening the page */}
          <div className="scroll"><Tbl><THead><Tr><Th>Title</Th><Th>Category</Th><Th>Effective</Th></Tr></THead>
            <TBody>{DOCUMENTS.map((d) => (
              <Tr key={d[0]} className="rowlink" tabIndex={0} onClick={() => openDoc(d)} onKeyDown={key(() => openDoc(d))}>
                <Td>{d[0]}</Td><Td><Tag className="tag">{d[1]}</Tag></Td><Td className="n">{d[2]}</Td>
              </Tr>))}</TBody></Tbl></div>
          <P className="small" style={{ marginTop: 10 }}>Telangana Public Health portal: <Lnk href="https://publichealth.telangana.gov.in/" target="_blank" rel="noreferrer">publichealth.telangana.gov.in</Lnk></P>
        </Section>
        <Section className="card w"><H2>Tender document templates</H2>
          <P className="small">Selected automatically from the work type and estimate value, then edited and finalised for each tender.</P>
          <div className="scroll"><Tbl><THead><Tr><Th>Work type</Th><Th>Basis</Th><Th>Value band</Th></Tr></THead>
            <TBody>{TEMPLATES.map((t, i) => (
              <Tr key={i} className="rowlink" tabIndex={0} onClick={() => openTpl(t)} onKeyDown={key(() => openTpl(t))}>
                <Td>{t[0]}</Td><Td>{t[1]}</Td><Td>{t[2]}</Td>
              </Tr>))}</TBody></Tbl></div>
        </Section>
      </div>
      {open && <Viewer doc={open} onClose={() => setOpen(null)} go={go} />}
    </>
  );
}