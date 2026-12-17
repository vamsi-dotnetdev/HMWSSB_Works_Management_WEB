// In-app guidance (tender 2.6 Usability – walkthroughs and tooltips for first-time users).
// A short walkthrough of the open page: highlights each part and explains it. Opens by itself on the
// first login and any time from the "Guide" button in the header.

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { origText } from '../lib/i18n.js';
import { KPI_TEXT, SEC_TEXT, BAR_TEXT, TABS_TEXT, SELECT_TEXT, textFor } from '../lib/guideText.js';
import { Block, Btn, P } from './ui/index.jsx';
import { LinearProgress, Paper } from '@mui/material';

export const openGuide = () => window.dispatchEvent(new Event('open-guide'));

// short descriptions of the menu pages, shown as tooltips on the left menu
export const PAGE_TIPS = {
  dashboard: 'Choose Module I, II or III, then see the key figures of that module and what is pending with you',
  gismap: 'All works on the map, hotspots, stores materials and cost analysis',
  reports: 'Registers, ageing of approvals and budget monitoring',
  proposals: 'List of all proposals with stage and pending officer',
  estimate: 'Prepare a new estimate in 8 steps and submit it for approval',
  workflow: 'Approve proposals level by level: AS, TS, tender, LOA, Schedule A, agreement',
  pending: 'Everything waiting for your signature, with days pending and overdue items',
  tenders: 'BOQ made from the TS estimate, and the tender register',
  bids: 'Bids received, comparative statement (L1) and LOA / Work Order register',
  agreements: 'Schedule A at the accepted tender % and the agreement register',
  agencies: 'Registered contractors: GST, PAN, validity; register new agencies',
  analysis: 'How each Standard Data rate is built up: material, labour, OH & CP',
  embook: 'Record and check measurements in the e-Measurement Book',
  safety: 'Safety forms, hazards, incidents, penalties and SLA',
  qc: 'In-house and third-party quality tests',
  materials: 'Gate passes from Stores against e-MBook usage, 7/F account',
  bills: 'Part and final bills, deductions, securities and payment',
  working: 'Updated estimate of an ongoing work with labour / material / machinery split',
  deviation: 'Excess and less quantities against the agreement',
  eoat: 'Extension of agreement time with or without fine',
  price: 'Price adjustment for materials and labour (G.O.35)',
  workslip: 'Work done estimate and work slip that closes the work',
  rates: 'SoR, monthly rates, hire charges and other rate masters',
  requests: 'Request new data, observed data or quotation rates',
  library: 'SoRs, G.O.s, proceedings and tender templates',
  admin: 'Users, roles, delegation, notifications and masters',
};

// Header and menu – shown at the end of every page's walkthrough
const HEADER = [
  ['.rail', 'Menu', 'All pages, grouped by module. Click a group to open it; the menu hides after you pick a page (☰ shows it again).'],
  ['.railfoot .seg', 'Language', 'Switch the whole website between English, Telugu and Urdu.'],
  ['.hdr .search', 'Search', 'Type a Proposal ID, name of work, AS or TS number and press Enter to open it.'],
  ['.hdr .user', 'Logged-in role', 'Your role and user ID. To work as another role, log out and log in again.'],
  ['[data-act="guide"]', 'Guide', 'Opens this walkthrough for the page you are on.'],
  ['[data-act="bell"]', 'Notifications', 'Items waiting for you, overdue approvals, safety and bank-guarantee alerts. Click an alert to open it.'],
  ['.hdr .pw', 'Change password', 'Change your password.'],
  ['.hdr .lo', 'Logout', 'Ends the session and returns to the login page.'],
];
const EXEC = ['embook', 'safety', 'qc', 'materials', 'bills', 'working', 'deviation', 'eoat', 'price', 'workslip'];
const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 8 && getComputedStyle(el).visibility !== 'hidden'; };
const txt = (el) => origText(el);

// Builds the walkthrough from what is on the page now: page title, selector, blue bar, tabs,
// every KPI card, every section heading, then the header and menu.
function collect(view) {
  const out = [];
  const main = document.querySelector('main');
  if (!main) return out;
  const h1 = main.querySelector('h1');
  if (shown(h1)) out.push({ el: h1, title: txt(h1), text: PAGE_TIPS[view] || '', text2: 'Use Next to go through every part of this page. Figures, rows and bars can be clicked to see the records behind them.' });
  const sel = main.querySelector('#execSel, #selP');
  if (shown(sel)) out.push({ el: sel.closest('label') || sel, title: EXEC.includes(view) ? 'Work' : 'Proposal', text: SELECT_TEXT[EXEC.includes(view) ? 'exec' : 'workflow'] || '' });
  const bar = main.querySelector('.sumbar');
  if (shown(bar)) out.push({ el: bar, title: 'Blue summary bar', text: BAR_TEXT[EXEC.includes(view) ? 'exec' : view] || 'Key details of the item shown on this page.' });
  const tabs = main.querySelector('.steps, .tabs');
  if (shown(tabs)) out.push({ el: tabs, title: view === 'estimate' ? 'Eight steps' : 'Tabs', text: TABS_TEXT[view] || TABS_TEXT.other });
  if (view === 'proposals') {
    const f = main.querySelector('#fHead');
    if (shown(f)) out.push({ el: f.closest('.row') || f, title: 'Filters', text: 'Filter by head of works and stage, or search by Proposal ID, name of work, AS or TS number.' });
    const t = main.querySelector('table');
    if (shown(t)) out.push({ el: t.closest('.scroll') || t, title: 'Proposals', text: 'Every proposal with head, estimate, status and the officer holding it. Click a row to open it on Approvals & Sanctions. Export Excel (CSV) downloads the list.' });
    const n = main.querySelector('.ph .btn.p');
    if (shown(n)) out.push({ el: n, title: '+ New proposal', text: 'Opens New Proposal Estimate to prepare a new estimate.' });
  }
  main.querySelectorAll('.kpi').forEach((k) => {
    if (!shown(k) || k.closest('.drill')) return;
    const label = txt(k.querySelector('span'));
    out.push({ el: k, title: label, text: textFor(KPI_TEXT, label) || 'Key figure of this page.' + (k.classList.contains('click') ? ' Click to see the records behind it.' : '') });
  });
  main.querySelectorAll('h2, h3').forEach((h) => {
    if (!shown(h) || h.closest('.sumbar, .drill, .kpi, .guide-tip')) return;
    const label = txt(h);
    if (!label) return;
    let t = textFor(SEC_TEXT, label);
    if (!t && view === 'rates') t = 'Rates of the selected SoR item for every size. Click a size to see the proposals that use that rate.';
    // h2: the whole card / section; h3: the heading with the block under it
    const box = h.tagName === 'H2' ? (h.closest('.card, .hero, section') || h.parentElement) : null;
    out.push({ el: box || h, extra: box ? null : h.nextElementSibling, title: label, text: t || PAGE_TIPS[view] || '' });
  });
  HEADER.forEach(([q, title, text]) => { const el = document.querySelector(q); if (shown(el)) out.push({ el, title, text }); });
  return out;
}

export default function Guide({ view }) {
  const { S, update } = useStore();
  const [i, setI] = useState(-1);
  const [steps, setSteps] = useState([]);
  const [box, setBox] = useState(null);
  const start = () => { const st = collect(view); setSteps(st); setI(st.length ? 0 : -1); };

  useEffect(() => {
    const open = () => start();
    window.addEventListener('open-guide', open);
    return () => window.removeEventListener('open-guide', open);
  }, [view]);
  // first login: show the walkthrough once
  useEffect(() => { if (S.session && !S.guideSeen) { const t = setTimeout(start, 700); return () => clearTimeout(t); } return undefined; }, [S.session && S.session.at]);
  useEffect(() => { setI(-1); }, [view]);

  function close() { setI(-1); if (!S.guideSeen) update((s) => { s.guideSeen = true; }); }
  const place = () => {
    const st = steps[i];
    if (i < 0 || !st || !st.el || !st.el.isConnected) { setBox(null); return; }
    let r = st.el.getBoundingClientRect();
    if (st.extra) { const e = st.extra.getBoundingClientRect(); r = { top: Math.min(r.top, e.top), left: Math.min(r.left, e.left), right: Math.max(r.right, e.right), bottom: Math.max(r.bottom, e.bottom) }; }
    setBox({ top: r.top, left: r.left, width: r.right - r.left, height: Math.min(r.bottom - r.top, window.innerHeight - 40) });
  };
  useLayoutEffect(() => {
    const st = steps[i];
    if (i < 0 || !st || !st.el) { setBox(null); return undefined; }
    const inRail = st.el.closest && st.el.closest('.rail, .hdr');
    if (!inRail) st.el.scrollIntoView({ block: st.el.getBoundingClientRect().height > window.innerHeight - 260 ? 'start' : 'center', behavior: 'instant' });
    if (!inRail) window.scrollBy(0, st.el.getBoundingClientRect().height > window.innerHeight - 260 ? -90 : 0);
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [i, steps]);

  useEffect(() => {
    if (i < 0) return undefined;
    const k = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && i < steps.length - 1) setI(i + 1); else if (e.key === 'ArrowLeft' && i > 0) setI(i - 1); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  if (i < 0 || !steps.length) return null;
  const { title, text, text2 } = steps[Math.min(i, steps.length - 1)];
  const below = box && box.top + box.height + 210 < window.innerHeight;
  const tipTop = box ? (below ? box.top + box.height + 12 : Math.max(12, Math.min(box.top - 200, window.innerHeight - 220))) : window.innerHeight / 2 - 80;
  const tipLeft = box ? Math.min(Math.max(12, box.left), window.innerWidth - 372) : window.innerWidth / 2 - 180;
  return (
    <div className="guide" role="dialog" aria-modal="true" aria-label="Page guide">
      {box && <Block className="guide-hl" style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }} />}
      {!box && <div className="guide-dim" />}
      {/* MUI Paper for the tip box, LinearProgress for "step x of y" */}
      <Paper elevation={10} className="guide-tip" style={{ top: tipTop, left: tipLeft }}>
        <small>Guide · {i + 1} / {steps.length}</small>
        <b>{title}</b>
        <P>{text}</P>
        {text2 && <P className="small">{text2}</P>}
        <LinearProgress variant="determinate" value={((i + 1) / steps.length) * 100} className="guide-dots" aria-hidden="true" sx={{ my: 1, borderRadius: 2 }} />
        <Block className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
          <Btn className="btn sm" onClick={close}>Skip</Btn>
          <Block className="row" style={{ gap: 6 }}>
            {i > 0 && <Btn className="btn sm" onClick={() => setI(i - 1)}>Back</Btn>}
            {i < steps.length - 1 ? <Btn className="btn sm p" onClick={() => setI(i + 1)}>Next</Btn> : <Btn className="btn sm p" onClick={close}>Done</Btn>}
          </Block>
        </Block>
      </Paper>
    </div>
  );
}
