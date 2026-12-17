// Demo login page: User ID + Password + Role.
// No real authentication: any user ID and password are accepted.
// The user picks a role from the hierarchy. If the user ID is in the user master, its role is pre-selected.
// In production this form would call the backend login API.

import React, { useState } from 'react';
import hmLogo from '../../assets/hmwssb-logo-full-white.png';
import scenery from '../../assets/login-scenery.jpg';
import { useStore } from '../../state/store.jsx';
import { USERS } from '../../lib/masters.js';
import { ROLES, OFFICER_COUNT } from '../../lib/constants.js';
import '../../styles/login.css';
import { Btn, H1, H2, Inp, NativeSel, P, Section } from '../../components/ui/index.jsx';

// Small line icons (stroke = currentColor)
const I = {
  estimate: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4" /><path d="M14 3l5 5v3M14 3v5h5M8 9h4M8 13h5M8 17h2" /><circle cx="17" cy="17" r="3.5" /><path d="M15.6 17l1 1 1.8-2" /></>,
  approve: <><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>,
  tender: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 14l2 2 4-4" /></>,
  mbook: <><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M8 20h8M12 16v4" /></>,
  safety: <><path d="M4 16a8 8 0 0 1 16 0" /><path d="M2 16h20v2H2zM12 8V5M9 9l-1-3M15 9l1-3" /></>,
  contract: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>,
  map: <><path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z" /><circle cx="12" cy="10" r="2" /></>,
  chart: <><path d="M4 20V10M10 20V6M16 20v-8M22 20H2" /><path d="M14 6l4-3 3 2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4M12 15v2" /></>,
  role: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0M16 6h5M16 10h5M17 14h4" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.8M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.4-1" /></>,
  drop: <><path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z" /></>,
  signin: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" /></>,
  shield: <><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>,
  pen: <><path d="M3 21c3-1 5-3 7-6M14 4l6 6-9 9H5v-6z" /></>,
  audit: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>,
};
const Ico = ({ n, s = 24 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[n]}</svg>
);

// Feature tiles – the scope areas of the tender, in workflow order
const FEATURES = [
  ['estimate', 'Proposals & Estimates'],
  ['approve', 'Approvals & AS / TS'],
  ['tender', 'Tender & Agreement'],
  ['mbook', 'e-MBook & Billing'],
  ['safety', 'Safety & Quality'],
  ['contract', 'Contract Management'],
  ['map', 'GIS Integration'],
  ['chart', 'Reports & Dashboards'],
];
// Bottom strip – features required by the tender (security, digital signatures, audit trail)
const BADGES = [['shield', 'Secure'], ['pen', 'Digital signatures'], ['audit', 'Complete audit trail']];

export default function Login() {
  const { S, update } = useStore();
  const [user, setUser] = useState('');
  const [pwd, setPwd] = useState('');
  const [role, setRole] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  // multi-factor authentication for administrative access (tender 2.6 Security – MFA for admin)
  const [mfa, setMfa] = useState(null);
  const [otp, setOtp] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const id = user.trim();
    if (!id || !pwd) return setErr('Enter user ID and password.');
    if (!role) return setErr('Select your role.');
    if (role === 'Admin' && !mfa) { setMfa({ code: String(100000 + Math.floor(Math.random() * 900000)), id }); setOtp(''); return undefined; }
    if (role === 'Admin' && otp.trim() !== mfa.code) return setErr('Enter the 6-digit OTP sent to the registered mobile.');
    update((s) => {
      s.role = role;
      s.session = { user: id, role, at: new Date().toISOString() };
    });
    window.location.hash = role === 'SPT' ? 'safety' : role === 'Agency' ? 'embook' : 'dashboard';
  };

  // pre-select the role when a known user ID is typed
  const knownRole = (id) => {
    const u = (S.users || USERS).find((x) => x.id.toLowerCase() === id.trim().toLowerCase());
    if (u) setRole(u.role);
  };

  return (
    <div className="login">
      {/* background: sky, city & treatment-plant scenery, swoosh and bottom wave */}
      <img className="lg-scene" src={scenery} alt="" />
      <svg className="lg-swoosh" viewBox="0 0 600 900" preserveAspectRatio="none" aria-hidden="true">
        <path d="M600 0H330C180 120 150 330 210 520c50 160 160 300 390 380z" fill="#ffffff1f" />
        <path d="M600 0H400C260 140 250 340 300 520c40 150 140 280 300 360z" fill="#bfe3ff33" />
      </svg>
      <svg className="lg-wave" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="lgW1" x1="0" x2="1"><stop offset="0" stopColor="#2f86e0" /><stop offset="1" stopColor="#4fb0f0" /></linearGradient>
          <linearGradient id="lgW2" x1="0" x2="1"><stop offset="0" stopColor="#0a3c8f" /><stop offset=".6" stopColor="#0d55bd" /><stop offset="1" stopColor="#1b74dc" /></linearGradient>
        </defs>
        <path d="M0 18C260 0 520 40 820 92s460 60 620 40V170H0z" fill="url(#lgW1)" />
        <path d="M0 40C280 26 540 70 840 116s440 50 600 34V170H0z" fill="url(#lgW2)" />
      </svg>

      <Section className="lg-side">
        <img className="lg-brand" src={hmLogo} alt="HMWSSB – Hyderabad Metropolitan Water Supply & Sewerage Board" />
        <hr />
        <div className="lg-prod">
          <span className="lg-dropi"><Ico n="drop" s={60} /></span>
          <div><b>Works Management</b><span>From proposal to work closure, in one system</span></div>
        </div>
        <H2 className="lg-tag">Digital works management for HMWSSB's water &amp; sewerage network</H2>
        <ul className="lg-feat">
          {FEATURES.map(([n, t]) => <li key={t}><Ico n={n} s={30} /><span>{t}</span></li>)}
        </ul>
      </Section>

      <Section className="lg-main">
        <form className="lg-card" onSubmit={submit} noValidate>
          <H1>Welcome Back!</H1>
          <P className="lg-sub">Sign in to access HMWSSB Works Management</P>

          <label className="lg-in">
            <Ico n="user" s={24} />
            <Inp value={user} onChange={(e) => { setUser(e.target.value); setErr(''); }} onBlur={(e) => knownRole(e.target.value)} autoComplete="username" placeholder="User ID" aria-label="User ID" />
          </label>

          <label className="lg-in">
            <Ico n="lock" s={24} />
            <Inp type={show ? 'text' : 'password'} value={pwd} onChange={(e) => { setPwd(e.target.value); setErr(''); }} autoComplete="current-password" placeholder="Password" aria-label="Password" />
            <Btn type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Ico n={show ? 'eye' : 'eyeOff'} s={22} /></Btn>
          </label>

          <label className="lg-in">
            <Ico n="role" s={24} />
                        <NativeSel value={role} onChange={(e) => { setRole(e.target.value); setErr(''); setMfa(null); }} aria-label="Role" className={role ? '' : 'lg-ph'}>
              <option value="" disabled>Select your role</option>
              <optgroup label="Officers">
                {ROLES.slice(0, OFFICER_COUNT).map((r) => <option key={r[0]} value={r[0]}>{r[1]}</option>)}
              </optgroup>
              <optgroup label="Departments & other users">
                {ROLES.slice(OFFICER_COUNT).map((r) => <option key={r[0]} value={r[0]}>{r[1]}</option>)}
              </optgroup>
            </NativeSel>
          </label>

          {mfa && (
            <div className="lg-mfa">
              <P><b>Second step – administrator login</b><br />A 6-digit OTP has been sent to the registered mobile ******4321. <span className="small">Prototype: the OTP is {mfa.code}.</span></P>
              <label className="lg-in">
                <Ico n="lock" s={24} />
                <Inp value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr(''); }} inputMode="numeric" autoComplete="one-time-code" placeholder="Enter OTP" aria-label="OTP" />
              </label>
              <Btn type="button" className="lg-link" onClick={() => { setMfa(null); setOtp(''); }}>Back</Btn>
            </div>
          )}
          {err && <P className="lg-err" role="alert">{err}</P>}

          <Btn className="lg-go" type="submit"><Ico n="signin" s={26} />{mfa ? 'Verify & Sign In' : 'Sign In'}</Btn>

          <svg className="lg-cardwave" viewBox="0 0 500 90" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 40C120 0 260 70 500 20V90H0z" fill="#dcefff" />
            <path d="M0 60C150 25 300 85 500 45V90H0z" fill="#bfe0fb" />
          </svg>
        </form>
      </Section>

      <ul className="lg-badges">
        {BADGES.map(([n, t]) => <li key={t}><Ico n={n} s={22} />{t}</li>)}
      </ul>
    </div>
  );
}
 