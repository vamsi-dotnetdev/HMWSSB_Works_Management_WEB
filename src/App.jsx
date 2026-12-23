// Layout + simple hash routing (#dashboard, #proposals, #estimate, ...)

import React, { useEffect, useState } from 'react';
import { Header, Sidebar, Footer, navLabel } from './components/Layout.jsx';
import { Toast } from './components/common.jsx';
import { Box } from '@mui/material';
import DocModal from './components/DocModal.jsx';
import { useStore } from './state/store.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Dashboard from './pages/dashboard/Dashboard.jsx';
import Proposals from './pages/proposals/Proposals.jsx';
import Estimate from './pages/estimate/Estimate.jsx';
import Workflow from './pages/approvals/Workflow.jsx';
import RateMasters from './pages/masters/RateMasters.jsx';
import RateRequests from './pages/masters/RateRequests.jsx';
import RateAnalysis from './pages/masters/RateAnalysis.jsx';
import PendingApprovals from './pages/approvals/PendingApprovals.jsx';
import Tenders from './pages/tender/Tenders.jsx';
import Bids from './pages/tender/Bids.jsx';
import Agreements from './pages/tender/Agreements.jsx';
import Agencies from './pages/tender/Agencies.jsx';
import Library from './pages/library/Library.jsx';
import Reports from './pages/dashboard/Reports.jsx';
import EMBook from './pages/execution/EMBook.jsx';
import Safety from './pages/execution/Safety.jsx';
import Quality from './pages/execution/Quality.jsx';
import Materials from './pages/execution/Materials.jsx';
import Bills from './pages/execution/Bills.jsx';
import WorkingEstimate from './pages/contract/WorkingEstimate.jsx';
import Deviation from './pages/contract/Deviation.jsx';
import Eoat from './pages/contract/Eoat.jsx';
import PriceAdjustment from './pages/contract/PriceAdjustment.jsx';
import WorkSlip from './pages/contract/WorkSlip.jsx';
import Admin from './pages/admin/Admin.jsx';
import GisMap from './pages/dashboard/GisMap.jsx';
import Login from './pages/auth/Login.jsx';
import ChangePassword from './components/ChangePassword.jsx';
import { useTranslator } from './lib/i18n.js';
import Guide from './components/Guide.jsx';
import Drill from './components/Drill.jsx';
import { canOpen, moduleById, moduleFor, ownerOf } from './lib/modules.js';
import { Block, Btn, H1, P } from './components/ui/index.jsx';

const PAGES = { dashboard: Dashboard, proposals: Proposals, estimate: Estimate, workflow: Workflow, pending: PendingApprovals, tenders: Tenders, bids: Bids, agreements: Agreements, agencies: Agencies,
  rates: RateMasters, analysis: RateAnalysis, requests: RateRequests, library: Library, reports: Reports,
  embook: EMBook, safety: Safety, qc: Quality, materials: Materials, bills: Bills,
  admin: Admin, gismap: GisMap, working: WorkingEstimate, deviation: Deviation, eoat: Eoat, price: PriceAdjustment, workslip: WorkSlip };
// Shown instead of a screen that is not part of the selected module (for example a typed address,
// the browser Back button or an old bookmark). The screen itself is never opened from here.
function HiddenScreen({ view, go }) {
  const { S, update } = useStore();
  const cur = moduleById(S.module);
  const own = ownerOf(view) || cur;
  return (
    <Block className="card" style={{ maxWidth: 720 }}>
      <H1>Not part of {cur.name}</H1>
      <P><b>{navLabel(view)}</b> belongs to <b>{own.name} – {own.title}</b>. It is hidden while {cur.name} is selected.</P>
      <Block className="row">
        <Btn className="btn p" data-act="switchModule" onClick={() => update((s) => { s.module = own.id; })}>Switch to {own.name}</Btn>
        <Btn className="btn" onClick={() => go('dashboard')}>Back to the {cur.name} dashboard</Btn>
      </Block>
    </Block>
  );
}

const currentView = () => { const v = (window.location.hash || '#dashboard').slice(1); return PAGES[v] ? v : 'dashboard'; };

// Shown after login while the works data is loading from the API, or when loading failed
function LoadingScreen() {
  const { loadErr, reload, logout } = useStore();
  return (
    <Box style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
      <Block className="card" style={{ maxWidth: 520, width: '100%', textAlign: 'center' }}>
        <H1>HMWSSB Works Management</H1>
        {loadErr ? (
          <>
            <P className="note bad" role="alert">{loadErr}</P>
            <Block className="row" style={{ justifyContent: 'center', gap: 8 }}>
              <Btn className="btn p" onClick={reload}>Try again</Btn>
              <Btn className="btn" onClick={logout}>Logout</Btn>
            </Block>
          </>
        ) : <P>Loading works data…</P>}
      </Block>
    </Box>
  );
}

export default function App() {
  const { S, update, toast, toastMsg } = useStore();
  const auth = useAuth();
  const [view, setView] = useState(currentView);
  const [min, setMin] = useState(false);
  useTranslator(S ? S.lang : 'en'); // whole site in the chosen language (EN / Telugu / Urdu)

  // hide the sidebar after opening a page (menu item, KPI card, button); the ☰ button shows it again.
  // Only on laptop / desktop – on phones the menu is a scrolling row and stays visible.
  const hideRail = () => { if (window.matchMedia('(min-width: 901px)').matches) setMin(true); };

  useEffect(() => {
    const on = () => { setView(currentView()); window.scrollTo(0, 0); hideRail(); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // after login the sidebar starts open (runs after the login's own page change)
  const loggedIn = !!(S && S.session);
  useEffect(() => { if (loggedIn) { const t = setTimeout(() => setMin(false), 50); return () => clearTimeout(t); } return undefined; }, [loggedIn]);

  // Not logged in -> show only the login page
  if (!auth.isLoggedIn) return <><Login /><Toast msg={toastMsg} /></>;
  // Logged in, works data still loading from the API
  if (!S) return <><LoadingScreen /><Toast msg={toastMsg} /></>;

  // open a screen from a button, card, row or notification. A screen of another module is opened only by
  // switching to that module first (with a message), so a hidden screen is never shown.
  const go = (v) => {
    const m = moduleFor(S.module, v);
    if (m !== S.module) { update((s) => { s.module = m; }); setView(v); toast('Switched to ' + moduleById(m).name + ' to open ' + navLabel(v)); }
    if (window.location.hash === '#' + v) { setView(v); hideRail(); } else window.location.hash = v;
  };
  const allowed = canOpen(S.module, view);
  const Page = PAGES[view];

  return (
    <>
      <Header onBurger={() => setMin((m) => !m)} go={go} />
      {/* MUI Box layout: side menu on the left, the page on the right */}
      <Box className={'app' + (min ? ' min' : '')}>
        <Sidebar view={view} onNav={hideRail} />
        <Box component="main" className="view" id="view">
          {allowed ? <Page go={go} /> : <HiddenScreen view={view} go={go} />}
          <Footer />
        </Box>
      </Box>
      <DocModal />
      <Drill />
      <ChangePassword />
      <Guide view={allowed ? view : 'hidden'} />
      <Toast msg={toastMsg} />
    </>
  );
}
