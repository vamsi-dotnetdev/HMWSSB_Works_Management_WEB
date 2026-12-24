// Signature box: opens when an officer clicks "… & sign", "Return for correction" or "Reject".
// The officer signs by drawing with the mouse, a finger, or a pen on a signature pad.
// The signature is kept as a small image with the approval entry (see pages/approvals/Workflow.jsx).

import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from '@mui/material';
import { Block, Btn, H2, Inp, Lbl, P, TBody, Tbl, Td, Th, Tr } from './ui/index.jsx';

const W = 900, H = 300; // drawing area; the saved image is smaller
const INKS = [['#12337f', 'Blue'], ['#111111', 'Black']];
const PENS = [[3, 'Thin'], [5, 'Medium'], [8, 'Thick']];

function paint(ctx, strokes) {
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  strokes.forEach((s) => {
    ctx.strokeStyle = s.ink; ctx.fillStyle = s.ink; ctx.lineWidth = s.pen;
    const [a, ...rest] = s.pts;
    ctx.beginPath();
    if (!rest.length) { ctx.arc(a[0], a[1], s.pen / 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.moveTo(a[0], a[1]);
    // smooth line: curve through the middle of every two points
    rest.forEach((p, i) => {
      const n = rest[i + 1];
      if (n) ctx.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2);
      else ctx.lineTo(p[0], p[1]);
    });
    ctx.stroke();
  });
}

// total length of the lines drawn, so that a single dot is not accepted as a signature
const inkLength = (strokes) => strokes.reduce((t, s) => t + s.pts.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - s.pts[i - 1][0], p[1] - s.pts[i - 1][1]) : 0), 0), 0);

// small image for saving
function smallImage(canvas) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 120;
  c.getContext('2d').drawImage(canvas, 0, 0, 360, 120);
  return c.toDataURL('image/png');
}

export default function SignBox({ action, info, role, user, onCancel, onSign }) {
  const [ink, setInk] = useState(INKS[0][0]);
  const [pen, setPen] = useState(5);
  const [strokes, setStrokes] = useState([]);
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState(''); // signature image, while the final question is open
  const cv = useRef(null);
  const live = useRef(null); // the line being drawn now

  useEffect(() => { if (cv.current) paint(cv.current.getContext('2d'), strokes); }, [strokes]);

  const at = (e) => { const b = cv.current.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
  const down = (e) => {
    if (e.button > 0 || live.current) return;
    e.preventDefault();
    cv.current.setPointerCapture(e.pointerId);
    live.current = { id: e.pointerId, ink, pen, pts: [at(e)] };
    paint(cv.current.getContext('2d'), [...strokes, live.current]);
    setErr('');
  };
  const move = (e) => {
    if (!live.current || live.current.id !== e.pointerId) return;
    const list = e.nativeEvent.getCoalescedEvents ? e.nativeEvent.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach((x) => live.current.pts.push(at(x)));
    paint(cv.current.getContext('2d'), [...strokes, live.current]);
  };
  const up = (e) => {
    if (!live.current || live.current.id !== e.pointerId) return;
    const { id, ...line } = live.current;
    live.current = null;
    setStrokes((s) => [...s, line]);
  };

  const sign = () => {
    if (inkLength(strokes) < 120) { setErr('Sign inside the box'); return; }
    if (!agree) { setErr('Tick the confirmation box'); return; }
    setAsk(smallImage(cv.current)); // open the final question
  };

  const submit = () => onSign({ img: ask, name: role, mode: 'draw' }, true);

  const doing = action === 'Reject' ? 'reject this proposal' : action.startsWith('Return') ? 'return this proposal for correction' : 'submit your signature';
  const okText = action === 'Reject' ? 'Sign and reject' : action.startsWith('Return') ? 'Sign and return' : 'Sign and submit';

  return (
    <Dialog open onClose={(e, why) => { if (why === 'escapeKeyDown') onCancel(); }} className="modal" PaperProps={{ className: 'box', 'aria-label': 'Signature', style: { maxWidth: 640, width: '100%' } }}>
      <H2>Sign: {action}</H2>
      <Tbl><TBody>{info.map(([k, v]) => <Tr key={k}><Th>{k}</Th><Td>{v}</Td></Tr>)}</TBody></Tbl>

      <P className="small" style={{ margin: '12px 0 6px' }}>Sign inside the box with the mouse, your finger, or a pen on a signature pad.</P>
      <canvas ref={cv} width={W} height={H} aria-label="Sign here" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ display: 'block', width: '100%', aspectRatio: '3 / 1', boxSizing: 'border-box', background: '#fff', border: '2px dashed #9db7da', borderRadius: 10, touchAction: 'none', cursor: 'crosshair' }} />
      <Block className="row" style={{ marginTop: 8, alignItems: 'center' }}>
        {INKS.map(([c, t]) => <Btn key={c} type="button" className={'btn sm' + (ink === c ? ' p' : '')} aria-pressed={ink === c} onClick={() => setInk(c)}>{t}</Btn>)}
        <span aria-hidden="true">|</span>
        {PENS.map(([w, t]) => <Btn key={w} type="button" className={'btn sm' + (pen === w ? ' p' : '')} aria-pressed={pen === w} onClick={() => setPen(w)}>{t}</Btn>)}
        <span aria-hidden="true">|</span>
        <Btn type="button" className="btn sm" disabled={!strokes.length} onClick={() => setStrokes((s) => s.slice(0, -1))}>Undo</Btn>
        <Btn type="button" className="btn sm" disabled={!strokes.length} onClick={() => setStrokes([])}>Clear</Btn>
      </Block>

      <Lbl className="f" style={{ marginTop: 10 }}>Name of the officer<Inp type="text" value={role} readOnly aria-label="Name of the officer" style={{ background: '#eef3fa', fontWeight: 700, cursor: 'not-allowed' }} /></Lbl>
      <P className="small" style={{ margin: '6px 0' }}>Taken from your login (User ID: {user}). The date and time are added by the system.</P>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
        <Inp type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErr(''); }} aria-label="Confirm" /> <span>I have checked this proposal and I confirm this action.</span>
      </label>

      {err && <Block className="note bad" style={{ marginTop: 8 }} role="alert">{err}</Block>}
      <Block className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
        <Btn type="button" className="btn" data-act="signCancel" onClick={onCancel}>Cancel</Btn>
        <Btn type="button" className="btn g" data-act="signOk" onClick={sign}>{okText}</Btn>
      </Block>

      {/* final question before the signature is submitted */}
      <Dialog open={!!ask} onClose={() => setAsk('')} className="modal" PaperProps={{ className: 'box', 'aria-label': 'Final confirmation', style: { maxWidth: 480, width: '100%' } }}>
        <H2>Are you sure?</H2>
        <P>You are about to {doing} as <b>{role}</b>. Have you reviewed the complete estimate?</P>
        <Tbl><TBody>{info.map(([k, v]) => <Tr key={k}><Th>{k}</Th><Td>{v}</Td></Tr>)}</TBody></Tbl>
        {ask && <img src={ask} alt="Your signature" style={{ display: 'block', height: 80, maxWidth: '100%', margin: '12px auto', background: '#fff' }} />}
        <P className="small">This cannot be changed after you submit. &quot;Review again&quot; closes this box so that you can check the estimate. You will have to sign again.</P>
        <Block className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
          <Btn type="button" className="btn" data-act="signReview" onClick={onCancel}>Review again</Btn>
          <Btn type="button" className="btn g" data-act="signYes" onClick={submit}>Yes, I have reviewed</Btn>
        </Block>
      </Dialog>
    </Dialog>
  );
}