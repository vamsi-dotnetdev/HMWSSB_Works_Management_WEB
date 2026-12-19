// Shared pieces for execution & contract screens: work selector, summary bar, approval chain

import React, { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Select } from './common.jsx';
import { CHAINS, canAct, chainRoles, contractValue, executed, scheduleA, openHazards, lineLabel } from '../lib/execution.js';
import { rs, amt, now, r2 } from '../lib/format.js';
import { Block, Btn, H1, Lbl, P, TextArea } from './ui/index.jsx';

export const worksInExecution = (S) => S.proposals.filter((p) => p.step >= 15 && !p.rejected);

export function useWork() {
  const { S, update } = useStore();
  const list = worksInExecution(S);
  const p = list.find((x) => x.id === S.execSel) || list.find((x) => x.exec) || list[0];
  const updW = (fn) => update((s) => { const x = s.proposals.find((y) => y.id === p.id); fn(x, s); });
  return { p, list, updW, S, update };
}

export function progressOf(p) {
  if (!p.exec) return 0;
  const ex = executed(p); const sa = scheduleA(p); const cv = contractValue(p) || 1;
  const done = sa.reduce((s, r) => s + Math.min(ex[r.key] || 0, r.q) * r.rate, 0);
  return Math.min(100, Math.round((done / cv) * 100));
}

export function WorkBar({ title, sub }) {
  const { p, list, update } = useWork();
  const { setDrill, setModal } = useStore();
  if (!p) return <><H1>{title}</H1><Block className="note i">No agreement has been concluded yet. Works appear here once the signed agreement is uploaded in Approvals &amp; Sanctions.</Block></>;
  const e = p.exec;
  // blue summary bar: every value opens the records behind it
  const nav = (v, o = {}) => { update((s) => { Object.assign(s, o); }); if (window.location.hash === '#' + v) window.dispatchEvent(new HashChangeEvent('hashchange')); else window.location.hash = v; };
  const prog = () => { const ex = executed(p); setDrill({ title: 'Progress – ' + p.id, sub: 'Progress = value of work recorded in the e-MBook (up to the agreement quantity) ÷ contract value. Item-wise:', cols: [{ h: 'Item' }, { h: 'Agreement', n: true }, { h: 'Recorded', n: true }, { h: 'Done', n: true }],
    rows: scheduleA(p).map((r) => ({ c: [lineLabel(r), r.q, r2(ex[r.key] || 0), Math.min(100, Math.round(((ex[r.key] || 0) / (r.q || 1)) * 100)) + '%'], open: { v: 'embook', execSel: p.id } })), foot: ['Overall', '', '', progressOf(p) + '%'] }); };
  const agency = () => { const ws = list.filter((x) => x.exec && e && x.exec.agency === e.agency);
    setDrill({ title: 'Agency – ' + (e ? e.agency : ''), sub: 'Works of this agency – click to open the e-MBook.', cols: [{ h: 'Work' }, { h: 'Name of work' }, { h: 'Contract value', n: true }, { h: 'Progress', n: true }], rows: ws.map((x) => ({ c: [x.id, x.name, amt(contractValue(x)), progressOf(x) + '%'], open: { v: 'embook', execSel: x.id } })) }); };
  return (
    <>
      <div className="ph">
        <div><H1>{title}</H1><P className="sub">{sub}</P></div>
        <Lbl className="f" style={{ minWidth: 280, flex: '0 1 470px' }}>Work (agreement concluded)
          <Select id="execSel" value={p.id} onChange={(v) => update((s) => { s.execSel = v; })} options={list.map((x) => [x.id, x.id + ' – ' + x.name.slice(0, 58)])} />
        </Lbl>
      </div>
      <div className="sumbar">
        <div className="drillable" title="Open the proposal and its approval trail" onClick={() => nav('workflow', { sel: p.id })}><small>{p.id} · {p.agr ? p.agr.no : ''}</small><b style={{ fontSize: 16 }}>{p.name}</b></div>
        <div className="drillable" title="View Schedule A" onClick={() => setModal({ kind: 'sa', pid: p.id })}><small>Contract value (Schedule A)</small><b style={{ fontSize: 18 }}>{rs(contractValue(p))}</b></div>
        <div className="drillable" onClick={agency}><small>Agency</small><b style={{ fontSize: 15 }}>{e ? e.agency : '—'}</b></div>
        <div className="drillable" onClick={prog}><small>Progress</small><b style={{ fontSize: 18 }}>{progressOf(p)}%</b></div>
        <div className="drillable" onClick={() => nav('embook')}><small>e-MBook</small><b style={{ fontSize: 15 }}>{e && e.emb && e.emb.step >= 3 ? e.emb.id : e && e.emb ? 'Issue in progress' : 'Not requested'}</b></div>
        {e && e.closed && <div><small>Status</small><b style={{ fontSize: 15 }}>Completed &amp; closed</b></div>}
        {e && openHazards(p).length > 0 && <div className="drillable" onClick={() => nav('safety')}><small>Safety gate</small><b style={{ fontSize: 15, color: '#ffe1d6' }}>Hazard open</b></div>}
      </div>
    </>
  );
}

// Generic approval chain: keeps the complete old-style UI visible for every role.
// Only the role assigned to the current stage can use the controls.
export function Chain({ name, state, onAct, blocks = [], doneText, verb }) {
  const { S } = useStore();
  const chain = CHAINS[name];
  const [rem, setRem] = useState('');
  const st = state.step;
  const done = st >= chain.length;
  const currentRoles = done ? [] : chainRoles(chain, st);

  // Enforce the current stage's role even if canAct permits demo-mode actions.
  const roleAllowed = !done && currentRoles.includes(S.role);
  const allowed = roleAllowed && canAct(S, chain, st) && blocks.length === 0;

  // Find the most recent completed action by this role in this approval chain.
  const lastActionByRole = [...(state.hist || [])].reverse().find((x) => x.by === S.role);
  const roleCompletedEarlier = !!lastActionByRole && lastActionByRole.s < st;
  const waitingFor = currentRoles.length ? currentRoles.join(' / ') : '';

  return (
    <div>
      <ol className="tl">
        {chain.map(([roles, t], i) => {
          const h = [...(state.hist || [])].reverse().find((x) => x.s === i);
          const isDone = i < st; const cur = i === st;
          return (
            <li key={i}>
              <span className={'dot ' + (isDone ? 'done' : cur ? 'cur' : '')}>{isDone ? '✔' : i + 1}</span>
              <div><b>{t}</b><div className="who">{roles.replace(/\//g, ' / ')}{h ? <> · {h.at} · {h.act} · <span className="dsc">✔ DSC</span></> : cur ? <> · <b style={{ color: 'var(--c4)' }}>pending</b></> : null}</div>
                {h && h.rem && h.rem !== t && <div className="small">“{h.rem}”</div>}</div>
            </li>
          );
        })}
      </ol>

      {done ? <Block className="note ok">{doneText || 'Completed.'}</Block> : (
        <Block className="card w" style={{ marginTop: 6 }}>
          <P className="small" style={{ marginTop: 0 }}>Pending with <b>{waitingFor}</b></P>

          {!roleAllowed && (
            <Block className="note i" style={{ marginBottom: 10 }}>
              {roleCompletedEarlier
                ? <>Your <b>{S.role}</b> stage has been completed successfully. Waiting for the next approval: <b>{waitingFor}</b>.</>
                : <>This stage is currently assigned to <b>{waitingFor}</b>. Your role (<b>{S.role}</b>) cannot approve or return it at this stage. The controls below are available in read-only mode.</>}
            </Block>
          )}

          {blocks.length > 0 && <Block className="note bad">{blocks.map((b, i) => <div key={i}>• {b}</div>)}</Block>}

          <Lbl className="f">Remarks<TextArea rows={2} value={rem} disabled={!allowed} onChange={(e) => setRem(e.target.value)} placeholder="Remarks recorded with the digital signature" /></Lbl>
          <Block className="row" style={{ marginTop: 10 }}>
            <Btn className="btn g" data-act="chain-approve" disabled={!allowed} onClick={() => { onAct('approve', rem || chain[st][1]); setRem(''); }}>{st === 0 ? (verb || 'Submit') : 'Approve'} &amp; sign</Btn>
            {st > 0 && <Btn className="btn" disabled={!allowed} onClick={() => { onAct('return', rem || 'Returned for correction'); setRem(''); }}>Return</Btn>}
          </Block>
        </Block>
      )}
    </div>
  );
}

// Apply a chain action to a {step, hist} object
export function applyChain(obj, chainName, kind, rem, role) {
  const chain = CHAINS[chainName];
  const by = chain[obj.step] ? chainRoles(chain, obj.step).includes(role) ? role : chainRoles(chain, obj.step)[0] : role;
  obj.hist = obj.hist || [];
  if (kind === 'return') { obj.hist.push({ s: obj.step, by, act: 'Returned', at: now(), rem }); obj.step = 0; return; }
  obj.hist.push({ s: obj.step, by, act: obj.step === 0 ? 'Submitted' : 'Approved', at: now(), rem });
  obj.step += 1;
}

export const money = (n) => (Math.abs(n) >= 1e5 ? amt(n) : rs(n));
export { r2 };
