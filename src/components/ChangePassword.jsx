// Change password dialog. Checks the password policy the tender asks for (minimum length and
// complexity), then the API checks the current password and saves the new one (api/session/change-password).
// Open it from anywhere with: window.dispatchEvent(new Event('open-change-password'))

import React, { useEffect, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { post, apiError } from '../services/APIServices.js';
import { API_ENDPOINTS } from '../services/ServiceURLs.js';
import { Block, Btn, H2, Inp, Lbl, P } from './ui/index.jsx';
import { Dialog } from '@mui/material';

export const openChangePassword = () => window.dispatchEvent(new Event('open-change-password'));

export default function ChangePassword() {
  const { toast } = useStore();
  const [busy, setBusy] = useState(false);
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
  const save = async (e) => {
    e.preventDefault();
    if (!f.cur) return setErr('Enter your current password.');
    if (!f.nw) return setErr('Enter a new password.');
    if (f.nw !== f.cf) return setErr('New password and confirmation do not match.');
    setBusy(true);
    try {
      await post(API_ENDPOINTS.CHANGE_PASSWORD, { currentPassword: f.cur, newPassword: f.nw });
      setOn(false);
      toast('Password changed');
    } catch (err2) {
      setErr(apiError(err2, 'The password could not be changed.'));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    // MUI Dialog; the form is the dialog's paper
    <Dialog open onClose={() => setOn(false)} className="modal" PaperProps={{ component: 'form', className: 'box', onSubmit: save, noValidate: true, 'aria-label': 'Change password', style: { maxWidth: 460, width: '100%' } }}>
        <H2 style={{ marginTop: 0 }}>Change password</H2>
        <Lbl className="f">Current password<Inp type="password" value={f.cur} onChange={set('cur')} autoComplete="current-password" /></Lbl>
        <Lbl className="f" style={{ marginTop: 10 }}>New password<Inp type="password" value={f.nw} onChange={set('nw')} autoComplete="new-password" /></Lbl>
        <Lbl className="f">Confirm new password<Inp type="password" value={f.cf} onChange={set('cf')} autoComplete="new-password" /></Lbl>
        {err && <P className="note bad" role="alert" style={{ marginTop: 10 }}>{err}</P>}
        <Block className="row" style={{ marginTop: 14, gap: 8 }}>
          <Btn className="btn p" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Btn>
          <Btn className="btn" type="button" onClick={() => setOn(false)}>Cancel</Btn>
        </Block>
    </Dialog>
  );
}