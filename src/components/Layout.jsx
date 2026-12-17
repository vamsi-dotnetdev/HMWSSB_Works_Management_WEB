// Header, sidebar and footer – built with MUI: AppBar/Toolbar (header), List + ListItemButton + Collapse
// (side menu), Badge (notification count), Paper (notification list)

import { openGuide, PAGE_TIPS } from './Guide.jsx';
import React, { useEffect, useRef, useState } from 'react';
import hmLogo from '../assets/hmwssb-logo-color.png';
import anLogo from '../assets/analogics-logo.png';
import { ROLES, I18N } from '../lib/constants.js';
import { useStore } from '../state/store.jsx';
import { pendingFor } from '../lib/workflow.js';
import { notifications, rolesFor } from '../lib/notify.js';
import { openChangePassword } from './ChangePassword.jsx';
import { canOpen, moduleById } from '../lib/modules.js';
import { worksInExecution } from './ExecCommon.jsx';
import { Inp, Lnk, P, Tag } from './ui/index.jsx';
import { AppBar, Toolbar, IconButton, Button, ButtonGroup, Badge, Avatar, Box, Stack, Paper, List, ListItemButton, Collapse, Chip, Typography } from '@mui/material';

const NAV = [
  // Dashboard – one page, so it shows as a single link
  { g: 'dash', icon: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', label: 'Dashboard', items: [
    { v: 'dashboard', label: 'Executive Dashboard', icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' }] },
  // GIS Map – separate group (single link)
  { g: 'gis', icon: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>', label: 'GIS Map', items: [
    { v: 'gismap', label: 'GIS Map', icon: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>' }] },
  // Reports & Registers – separate group (single link)
  { g: 'rep', icon: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', label: 'Reports & Registers', items: [
    { v: 'reports', label: 'Reports & Registers', icon: '<path d="M3 12h4l3-8 4 16 3-8h4"/>' }] },
  { g: 'prop', icon: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', label: 'Proposals & Estimates', items: [
    { v: 'proposals', label: 'All Proposals', icon: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>' },
    { v: 'estimate', label: 'New Estimate', icon: '<path d="M12 5v14M5 12h14"/>' }] },
  { g: 'appr', icon: '<path d="M9 12l2 2 4-4"/><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>', label: 'Approvals & Sanctions', items: [
    { v: 'pending', label: 'My Pending Approvals', badge: true, icon: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>' },
    { v: 'workflow', label: 'AS / TS · Tender · LOA', icon: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>' }] },
  { g: 'tend', icon: '<path d="M14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10"/><path d="M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>', label: 'Tendering & Contracts', items: [
    { v: 'tenders', label: 'BOQ & Tenders', icon: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>' },
    { v: 'bids', label: 'Bids & LOA / Work Orders', icon: '<path d="M3 3v18h18"/><path d="M7 16V11M12 16V7M17 16v-3"/>' },
    { v: 'agreements', label: 'Schedule A & Agreements', icon: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 17c1.5-2 3-2 4 0s2.5 2 4 0"/>' },
    { v: 'agencies', label: 'Agencies', icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>' }] },
  { g: 'exec', icon: '<path d="M2 20h20M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/>', label: 'Execution & Billing', items: [
    { v: 'embook', label: 'e-MBook & Measurements', icon: '<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 8h8M8 12h8M8 16h5"/>' },
    { v: 'safety', label: 'Safety & SPT', icon: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M12 8v5M12 16h.01"/>' },
    { v: 'qc', label: 'Quality Control', icon: '<path d="M9 3h6M10 3v6L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-10V3"/>' },
    { v: 'materials', label: 'Materials (IMS)', icon: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/>' },
    { v: 'bills', label: 'Bills & Payments', icon: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>' }] },
  { g: 'cont', icon: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15l2 2 4-4"/>', label: 'Contract Management', items: [
    { v: 'working', label: 'Working Estimate', icon: '<path d="M4 20h16M6 16l4-8 4 5 4-9"/>' },
    { v: 'deviation', label: 'Deviation Statement', icon: '<path d="M7 7h10v10"/><path d="M7 17L17 7"/>' },
    { v: 'eoat', label: 'Extension of Time (EOAT)', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>' },
    { v: 'price', label: 'Price Adjustment', icon: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
    { v: 'workslip', label: 'Work Done & Work Slip', icon: '<path d="M9 12l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/>' }] },
  { g: 'rate', icon: '<path d="M6 3h12M6 8h12M14 21L6 13h3a5 5 0 0 0 0-10"/>', label: 'Rate Masters', items: [
    { v: 'rates', label: 'SoR & Master Data', icon: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>' },
    { v: 'analysis', label: 'Master Data – Rate Analysis', icon: '<path d="M4 4h16v16H4z"/><path d="M4 10h16M10 4v16"/>' },
    { v: 'requests', label: 'New Data / OD / Quotations', icon: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>' }] },
  { g: 'lib', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>', label: 'Technical Library', items: [
    { v: 'library', label: 'SoR, G.O.s & Templates', icon: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6"/>' }] },
  { g: 'admin', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', label: 'Administration', items: [
    { v: 'admin', label: 'Users, Roles & Masters', icon: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>' }] },
];

// name of a screen as shown in the side menu (used in messages)
export const navLabel = (v) => { for (const g of NAV) { const i = g.items.find((x) => x.v === v); if (i) return i.label; } return v; };

// side menu of one module: common groups always, other groups only with the screens of that module
export const navFor = (moduleId) => NAV.map((g) => ({ ...g, items: g.items.filter((i) => canOpen(moduleId, i.v)) })).filter((g) => g.items.length);

const Svg = ({ d }) => <span className="ico"><svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: d }} /></span>;

function Bell({ go }) {
  const { S, update, toast } = useStore();
  const [open, setOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const seen = S.notifSeen || [];
  // only the alerts of the selected module; alerts of the other modules are counted below the list
  const all = notifications(S).filter((n) => !seen.includes(n.id));
  const unread = all.filter((n) => canOpen(S.module, n.go));
  const elsewhere = all.length - unread.length;

  const pick = (n) => {
    setOpen(false);

    update((s) => {
      if (n.sel) s.sel = n.sel;
      if (n.exec) s.execSel = n.exec;

      if (Object.prototype.hasOwnProperty.call(n, 'estOpen')) {
        s.estOpen = n.estOpen;
      }

      if (Number.isInteger(n.estStep)) {
        s.estStep = n.estStep;
      }

      s.notifSeen = [...new Set([...(s.notifSeen || []), n.id])];
    });

    go(n.go);
  };

  const markAllRead = () => {
    update((s) => {
      const ids = notifications(s).filter((n) => canOpen(s.module, n.go)).map((n) => n.id);

      s.notifSeen = [
        ...new Set([...(s.notifSeen || []), ...ids]),
      ];
    });

    toast("All notifications marked as read");
  };

  // MUI: IconButton + Badge for the bell, Paper + List for the drop-down list of notifications
  return (
    <Box ref={bellRef} sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1 }}>
      <Button className="hbtn guide-btn" data-act="guide" onClick={openGuide} title="Walkthrough of this page">
        Guide
      </Button>

      <IconButton className="hbtn" data-act="bell" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Badge badgeContent={unread.length} color="secondary" className="bell-badge">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
        </Badge>
      </IconButton>

      {open && (
        <Paper elevation={8} className="bell-pop" sx={{ position: 'absolute', right: 0, top: 48, width: 'min(380px, 90vw)', maxHeight: 420, overflow: 'auto', zIndex: 40, p: 1.5 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="subtitle2" component="b">Notifications</Typography>
            <Button className="btn sm" size="small" variant="outlined" onClick={markAllRead} disabled={unread.length === 0}>
              Mark all read
            </Button>
          </Stack>

          {unread.length ? (
            <List dense disablePadding>
              {unread.map((n) => (
                <ListItemButton key={n.id} onClick={() => pick(n)} divider sx={{ borderRadius: 1, gap: 1, alignItems: 'flex-start' }}>
                  <Tag className={'tag ' + (n.kind === 'Overdue' || n.kind === 'Safety' || n.kind === 'BG alert' ? 'acc' : n.kind === 'Update' ? 'ok' : '')}>{n.kind}</Tag>
                  <Typography variant="body2" component="span">{n.text}</Typography>
                </ListItemButton>
              ))}
            </List>
          ) : (
            <P className="small">No unread notifications in {moduleById(S.module).name}.</P>
          )}
          {elsewhere > 0 && <P className="small" style={{ marginBottom: 0 }}>{elsewhere} more unread in the other modules – choose the module on the Dashboard to see them.</P>}

          <P className="small" style={{ marginBottom: 0 }}>
            Alerts shown here are stored in this browser. External delivery is not connected.
          </P>
        </Paper>
      )}
    </Box>
  );
}
export function Header({ onBurger, go }) {
  const { S, update, toast } = useStore();
  const [q, setQ] = useState('');
  const role = ROLES.find((r) => r[0] === S.role);
  const mod = moduleById(S.module);
  const search = (e) => {
    e.preventDefault();
    const t = q.trim();
    if (mod.id === 'm1') {
      // Module I: proposal ID / AS / TS / FCN number opens the proposal, any other text filters All Proposals
      const hit = S.proposals.find((p) => !p.sample && [p.id, p.asNo, p.tsNo, p.fcn].includes(t));
      if (hit) { update((s) => { s.sel = hit.id; }); go('workflow'); return; }
      update((s) => { s.filt = { head: '', grp: '', q: t }; });
      go('proposals');
      return;
    }
    // Modules II and III: works under execution, by work ID, agreement / LOA number or name of work
    if (!t) return;
    const low = t.toLowerCase();
    const hit = worksInExecution(S).find((p) => [p.id, p.asNo, p.tsNo, p.loa, p.agr && p.agr.no].includes(t) || p.name.toLowerCase().includes(low));
    if (!hit) { toast('No work under execution matches "' + t + '"'); return; }
    update((s) => { s.execSel = hit.id; });
    go(mod.id === 'm2' ? 'embook' : 'working');
  };
  // MUI AppBar + Toolbar: logo, title, search box, user, notifications, password and logout
  return (
    <AppBar position="sticky" color="inherit" elevation={0} className="hdr-bar">
      <Toolbar disableGutters className="hdr">
        <IconButton className="burger" onClick={onBurger} aria-label="Show or hide menu">☰</IconButton>
        <Lnk className="logo" href="#dashboard" aria-label="HMWSSB home">
          <img className="full" src={hmLogo} alt="HMWSSB – Hyderabad Metropolitan Water Supply & Sewerage Board" />
        </Lnk>
        <Box className="ttl">
          <b>HMWSSB Works Management</b>
          <span className="mod-sub" title={mod.name + ' – ' + mod.title}>{mod.name} · {mod.short}</span>
        </Box>
        <Box component="form" className="search" role="search" onSubmit={search}>
          <Inp type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={mod.id === 'm1' ? 'Search Proposal ID / name of work / AS / TS no.' : 'Search work ID / name of work / agreement no.'} aria-label={mod.id === 'm1' ? 'Search proposals' : 'Search works under execution'} style={{ width: '100%' }} />
        </Box>
        <img className="an" src={anLogo} alt="Analogics logo" />
        <Box className="user">
          <Box className="who">
            {/* role is fixed for the session – to use another role, log out and log in again */}
            <b className="rname" id="role">{role ? role[1] : S.role}</b>
            <small>{S.session ? S.session.user : role[2]}</small>
          </Box>
          <Avatar className="ava">{S.role[0]}</Avatar>
        </Box>
        <Bell go={go} />
        <Button className="hbtn pw" onClick={openChangePassword}>Change password</Button>
        <Button className="hbtn lo" onClick={() => { update((s) => { s.session = null; }); window.location.hash = 'dashboard'; toast('You have been logged out'); }}>Logout</Button>
      </Toolbar>
    </AppBar>
  );
}

export function Sidebar({ view, onNav }) {
  const { S, update } = useStore();
  const t = (k) => (I18N[S.lang] || {})[k] || k;
  const pend = rolesFor(S).reduce((n, r) => n + pendingFor(S.proposals, r).length, 0);
  // When you go to a page, its menu group opens (clears an earlier "closed" choice for that group)
  const nav = navFor(S.module); // common groups + the groups of the selected module
  const curGrp = (nav.find((g) => g.items.some((i) => i.v === view)) || {}).g;
  useEffect(() => {
    if (curGrp && (S.open || {})[curGrp] === false) update((s) => { delete s.open[curGrp]; });
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  // click on a page link: reset the New Estimate form when needed, then close the mobile menu
  const clickItem = (i) => {
    if (i.v === 'estimate') update((s) => { s.estOpen = null; s.estStep = 0; });
    if (onNav) onNav();
  };

  // MUI List: one ListItemButton per menu group (opens / closes with Collapse) and one per page link.
  // A group with only one page is shown as a single link (no main group, no sub item).
  return (
    <Box component="nav" className="rail" aria-label="Main">
      {nav.map((grp) => {
        // ---- group with only one page: show it as a single link ----
        if (grp.items.length === 1) {
          const i = grp.items[0];
          const on = view === i.v;
          return (
            <Box key={grp.g} className={'grp single' + (on ? ' open' : '')}>
              <ListItemButton component="a" href={'#' + i.v} selected={on} className={'grp-btn nav' + (on ? ' on' : '')}
                onClick={() => clickItem(i)} title={PAGE_TIPS[i.v]}>
                <Svg d={grp.icon} /><span>{t(grp.label)}</span>
                {i.badge && pend > 0 && <Chip size="small" color="secondary" className="badge" label={pend} />}
              </ListItemButton>
            </Box>
          );
        }

        // ---- group with more than one page: main group + sub items ----
        // a group the user opened or closed keeps that choice; otherwise the group of the current page is open
        const saved = (S.open || {})[grp.g];
        const open = saved !== undefined ? saved : grp.items.some((i) => i.v === view);
        return (
          <Box key={grp.g} className={'grp' + (open ? ' open' : '')}>
            <ListItemButton className="grp-btn" onClick={() => update((s) => { s.open = s.open || {}; s.open[grp.g] = !open; })} aria-expanded={open}>
              <Svg d={grp.icon} /><span>{t(grp.label)}</span><span className="car">▼</span>
            </ListItemButton>
            <Collapse in={open} timeout="auto">
              <List disablePadding className="subs">
                {grp.items.map((i) => (
                  <ListItemButton component="a" key={i.v} selected={view === i.v} className={'nav' + (view === i.v ? ' on' : '')} href={'#' + i.v}
                    onClick={() => clickItem(i)} title={PAGE_TIPS[i.v]}>
                    <Svg d={i.icon} /><span>{t(i.label)}</span>
                    {i.badge && pend > 0 && <Chip size="small" color="secondary" className="badge" label={pend} />}
                  </ListItemButton>
                ))}
              </List>
            </Collapse>
          </Box>
        );
      })}
    </Box>
  );
}

export function Footer() {
  return (
    <Box component="footer" className="foot">
      <span>Hyderabad Metropolitan Water Supply &amp; Sewerage Board · Works Management (prototype)</span>
      <span><img src={anLogo} alt="" />Designed &amp; developed by Analogics</span>
    </Box>
  );
}