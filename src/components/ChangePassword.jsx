// Change password dialog (demo). Checks the password policy the tender asks for:
// minimum length and complexity. Nothing is sent anywhere; in production this calls the backend.
// Open it from anywhere with: window.dispatchEvent(new Event('open-change-password'))

import React, { useEffect, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Block, Btn, H2, Inp, Lbl, P } from './ui/index.jsx';
import { Dialog } from '@mui/material';

export const openChangePassword = () => window.dispatchEvent(new Event('open-change-password'));

const RULES = [
  ['At least 8 characters', (p) => p.length >= 8],
  ['An upper-case letter (A–Z)', (p) => /[A-Z]/.test(p)],
  ['A lower-case letter (a–z)', (p) => /[a-z]/.test(p)],
  ['A number (0–9)', (p) => /\d/.test(p)],
  ['A special character (e.g. @ # $ %)', (p) => /[^A-Za-z0-9]/.test(p)],
];

export default function ChangePassword() {
  const { update, toast } = useStore();
  const [on, setOn] = useState(false);
  const [f, setF] = useState({ cur: '', nw: '', cf: '' });
  const [err, setErr] = useState('');

  useEffect(() => {
    const o = () => { setOn(true); setF({ cur: '', nw: '', cf: '' }); setErr(''); };
    const k = (e) => { if (e.key === 'Escape') setOn(false); };
    window.addEventListener('open-change-password', o);
    document.addEventListener('keydown', k);
    return () => { window.removeEventListener('open-change-password', o); document.removeEventListener('keydown', k); };
  }, []);
  if (!on) return null;

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(''); };
  const ok = RULES.every(([, t]) => t(f.nw));
  const save = (e) => {
    e.preventDefault();
    if (!f.cur) return setErr('Enter your current password.');
    if (!ok) return setErr('The new password does not meet the password policy.');
    if (f.nw === f.cur) return setErr('The new password must be different from the current one.');
    if (f.nw !== f.cf) return setErr('New password and confirmation do not match.');
    update((s) => { if (s.session) s.session.pwdChanged = new Date().toISOString(); });
    setOn(false);
    toast('Password changed');
  };

  return (
    // MUI Dialog; the form is the dialog's paper
    <Dialog open onClose={() => setOn(false)} className="modal" PaperProps={{ component: 'form', className: 'box', onSubmit: save, noValidate: true, 'aria-label': 'Change password', style: { maxWidth: 460, width: '100%' } }}>
        <H2 style={{ marginTop: 0 }}>Change password</H2>
        <Lbl className="f">Current password<Inp type="password" value={f.cur} onChange={set('cur')} autoComplete="current-password" /></Lbl>
        <Lbl className="f" style={{ marginTop: 10 }}>New password<Inp type="password" value={f.nw} onChange={set('nw')} autoComplete="new-password" /></Lbl>
        <ul className="small" style={{ margin: '8px 0', paddingLeft: 18 }}>
          {RULES.map(([t, test]) => <li key={t} style={{ color: f.nw && test(f.nw) ? 'var(--ok)' : 'var(--mute)' }}>{f.nw && test(f.nw) ? '✓ ' : ''}{t}</li>)}
        </ul>
        <Lbl className="f">Confirm new password<Inp type="password" value={f.cf} onChange={set('cf')} autoComplete="new-password" /></Lbl>
        {err && <P className="note bad" role="alert" style={{ marginTop: 10 }}>{err}</P>}
        <Block className="row" style={{ marginTop: 14, gap: 8 }}>
          <Btn className="btn p" type="submit">Change password</Btn>
          <Btn className="btn" type="button" onClick={() => setOn(false)}>Cancel</Btn>
        </Block>
    </Dialog>
  );
}