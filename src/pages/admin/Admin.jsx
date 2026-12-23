// Administration: users (from the database, api/User), role permissions, delegation, approval time limits, statutory & penalty masters

import React, { useCallback, useEffect, useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Field, Select } from '../../components/common.jsx';
import { ROLES, STEPS, OFFICER_COUNT } from '../../lib/constants.js';
import { FUNCTIONS, PERMS0, TIME0, PENALTIES } from '../../lib/masters.js';
import { inr, today } from '../../lib/format.js';
import { pendingFor } from '../../lib/workflow.js';
import { get, post, apiError } from '../../services/APIServices.js';
import { API_ENDPOINTS } from '../../services/ServiceURLs.js';
import { Block, Btn, H1, H2, H3, Inp, Lbl, P, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const TABS = [['users', 'Users'], ['perms', 'Roles & permissions'], ['deleg', 'Delegation'], ['time', 'Approval time limits'], ['stat', 'Statutory additions'], ['pen', 'Penalty master'], ['notif', 'Notifications (SMS / WhatsApp / email)']];

// Notification channels with fallback (tender 2.6 Integration: SMS, WhatsApp etc. configurable with fallback)
const CHANNELS = ['In-app', 'Email', 'SMS', 'WhatsApp'];
const EVENTS = ['Proposal pending for approval', 'Approval overdue beyond time limit', 'Proposal returned / rejected', 'Safety hazard / incident reported', 'Safety inspection overdue', 'Bank guarantee expiring (30 days)', 'Bill payment released', 'New monthly rates published'];
const NOTIF0 = { on: { 'In-app': true, Email: true, SMS: true, WhatsApp: false }, order: ['WhatsApp', 'SMS', 'Email'], ev: Object.fromEntries(EVENTS.map((e, i) => [e, { 'In-app': true, Email: true, SMS: i < 6, WhatsApp: i === 3 || i === 6 }])), sms: 'Telangana SMS gateway (DLT registered)', wa: 'WhatsApp Business API' };

function NotifTab() {
  const { S, update, toast } = useStore();
  const n = S.notif || NOTIF0;
  const set = (fn) => update((s) => { s.notif = JSON.parse(JSON.stringify(s.notif || NOTIF0)); fn(s.notif); });
  const move = (i, d) => set((x) => { const j = i + d; if (j < 0 || j >= x.order.length) return; [x.order[i], x.order[j]] = [x.order[j], x.order[i]]; });
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
      <Block className="card"><H2>Events and channels</H2>
        <div className="scroll"><Tbl><THead><Tr><Th>Event</Th>{CHANNELS.map((c) => <Th key={c} className="n">{c}</Th>)}</Tr></THead>
          <TBody>{EVENTS.map((e) => <Tr key={e}><Td>{e}</Td>{CHANNELS.map((c) => <Td key={c} className="n"><Inp type="checkbox" aria-label={e + ' – ' + c} checked={!!n.ev[e][c]} disabled={!n.on[c]} onChange={(x) => { const v = x.target.checked; set((y) => { y.ev[e][c] = v; }); }} /></Td>)}</Tr>)}</TBody>
        </Tbl></div>
      </Block>
      <Block className="card"><H2>Channels and fallback</H2>
        {CHANNELS.map((c) => <Lbl key={c} className="chk" style={{ cursor: 'pointer' }}><Inp type="checkbox" checked={!!n.on[c]} disabled={c === 'In-app'} onChange={(x) => { const v = x.target.checked; set((y) => { y.on[c] = v; }); }} /><span><b>{c}</b>{c === 'SMS' ? ' · ' + n.sms : c === 'WhatsApp' ? ' · ' + n.wa : c === 'Email' ? ' · HMWSSB mail server' : ' · always on'}</span></Lbl>)}
        <H3 style={{ marginTop: 12 }}>Fallback order</H3>
        <P className="small" style={{ marginTop: 0 }}>If a message cannot be delivered on a channel, the next channel in this order is tried.</P>
        <ol style={{ paddingLeft: 18, margin: 0 }}>{n.order.map((c, i) => <li key={c} style={{ marginBottom: 4 }}>{c} {!n.on[c] && <Tag className="tag mute">off</Tag>} <Btn className="btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={'Move ' + c + ' up'}>↑</Btn> <Btn className="btn sm" disabled={i === n.order.length - 1} onClick={() => move(i, 1)} aria-label={'Move ' + c + ' down'}>↓</Btn></li>)}</ol>
        <Btn className="btn" style={{ marginTop: 12 }} onClick={() => { const first = n.order.find((c) => n.on[c]) || 'In-app'; toast('Test message sent by ' + first + ' – delivered'); }}>Send test message</Btn>
        <P className="small">Gateway accounts are configured with the backend; the prototype only stores the settings.</P>
      </Block>
    </div>
  );
}

// Users from the database (api/User). Mapped to the shape the page used before: { id, role, place, active }.
function useUsers(open) {
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await get(API_ENDPOINTS.GETALLUSERS);
      setUsers((res.data || []).map((u) => ({ userId: u.userId, id: u.name, role: u.roleKey, place: u.place || '', active: u.status === 'active', lastLoginAt: u.lastLoginAt })));
    } catch (e) {
      setErr(apiError(e, 'Could not load the users.'));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { if (open) load(); }, [open, load]);
  return { users, err, loading, load };
}

export default function Admin() {
  const { S, update, toast, reset } = useStore();
  const [tab, setTab] = useState('users');
  const [u, setU] = useState({ id: '', role: 'Manager', place: '', pwd: '' });
  const [busy, setBusy] = useState(false);
  const [d, setD] = useState({ from: 'GM', to: 'CGM', fromDate: today(), toDate: '', reason: '' });
  const { users, err: usersErr, loading: usersLoading, load: loadUsers } = useUsers(tab === 'users');
  const perms = S.perms || PERMS0;
  const times = S.timeLimits || TIME0;
  const stat = S.statMaster;
  const pens = S.penaltyMaster || PENALTIES;
  const roleName = (k) => (ROLES.find((r) => r[0] === k) || [k, k])[1];
  // drill-down: what is pending with a role / at a level, and where a penalty was imposed
  const { setDrill } = useStore();
  const ageOf = (p) => { const h = p.hist[p.hist.length - 1]; return h ? Math.max(0, Math.round((Date.now() - new Date(h.at.replace(' ', 'T'))) / 864e5)) : 0; };
  const userDrill = (x) => { const ps = pendingFor(S.proposals, x.role);
    setDrill({ title: x.id + ' – ' + roleName(x.role), sub: `${x.place} · ${x.active ? 'active' : 'inactive'}. Proposals pending with this role – click to open:`, cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Step' }, { h: 'Days pending', n: true }],
      rows: ps.map((p) => ({ c: [p.id, p.name, STEPS[p.step].t, ageOf(p)], open: { v: 'workflow', sel: p.id } })) }); };
  const stepDrill = (i) => { const ps = S.proposals.filter((p) => !p.sample && !p.rejected && p.step === i);
    setDrill({ title: STEPS[i].t, sub: `Time limit ${times[i]} days. Proposals now at this level – click to open:`, cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Days pending', n: true }, { h: 'Status' }],
      rows: ps.map((p) => ({ c: [p.id, p.name, ageOf(p), ageOf(p) > times[i] ? 'Overdue' : 'Within limit'], open: { v: 'workflow', sel: p.id } })) }); };
  const penDrill = (n) => { const list = S.proposals.filter((p) => p.exec).flatMap((p) => p.exec.safety.penalties.filter((x) => x.type === n).map((x) => ({ p, x })));
    setDrill({ title: 'Penalties imposed – ' + n, sub: 'Click to open the Safety page of the work.', cols: [{ h: 'Work' }, { h: 'Reason / location' }, { h: 'On' }, { h: 'Status' }, { h: 'Amount (₹)', n: true }],
      rows: list.map(({ p, x }) => ({ c: [p.id, x.reason, x.at, x.recovered ? 'Recovered' : 'To recover', inr(x.amt, 0)], open: { v: 'safety', execSel: p.id } })), foot: ['Total', '', '', '', inr(list.reduce((a, y) => a + y.x.amt, 0), 0)] }); };

  return (
    <>
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <H1>Administration</H1>
        {/* Demo helper (Admin only): put the sample data back in the database, for every user */}
        <Btn className="btn sm" data-act="resetDemo" disabled={busy} onClick={async () => {
          if (!window.confirm('Delete ALL proposals, estimates and changes saved in the database (for every user) and start again with the sample data?')) return;
          setBusy(true);
          try { await reset(); toast('Data reset to the sample data'); } catch (e) { toast(apiError(e, 'Reset failed.')); } finally { setBusy(false); }
        }}>Reset demo data</Btn>
      </Block>
      <P className="sub">Users, roles and permissions, delegation of powers, approval time limits and the masters used across the application. Users and sign-in come from the database; the other tabs are saved for all users.</P>
      <div className="tabs">{TABS.map(([k, t]) => <Btn key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</Btn>)}</div>

      {tab === 'users' && (
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
          <Block className="card"><H2>Users</H2>
            <div className="scroll"><Tbl><THead><Tr><Th>User ID</Th><Th>Role</Th><Th>Jurisdiction / organisation</Th><Th>Status</Th></Tr></THead>
              <TBody>{users.map((x, i) => <Tr key={x.userId} className="click" onClick={(ev) => { if (!ev.target.closest("button")) userDrill(x); }}><Td>{x.id}</Td><Td>{roleName(x.role)}</Td><Td>{x.place}</Td>
                <Td><Btn className={'btn sm' + (x.active ? ' g' : '')} disabled={busy} onClick={async () => {
                  setBusy(true);
                  try { const r = await post(API_ENDPOINTS.UPDATEUSERSTATUS, { userId: x.userId, status: x.active ? 'inactive' : 'active' }); toast(r.message); await loadUsers(); }
                  catch (e) { toast(apiError(e)); } finally { setBusy(false); }
                }}>{x.active ? 'Active' : 'Inactive'}</Btn></Td></Tr>)}</TBody></Tbl></div>
            {usersLoading && <P className="small">Loading users…</P>}
            {usersErr && <P className="note bad" role="alert">{usersErr}</P>}
          </Block>
          <Block className="card"><H2>Add user</H2>
            <div className="grid">
              <Field label="User ID" req><Inp type="text" value={u.id} onChange={(e) => setU({ ...u, id: e.target.value })} placeholder="e.g. mgr.habsiguda" /></Field>
              <Field label="Role"><Select value={u.role} onChange={(v) => setU({ ...u, role: v })} options={ROLES.map((r) => [r[0], r[1]])} /></Field>
              <Field label="Jurisdiction / organisation"><Inp type="text" value={u.place} onChange={(e) => setU({ ...u, place: e.target.value })} /></Field>
              <Field label="Password" req><Inp type="password" value={u.pwd} onChange={(e) => setU({ ...u, pwd: e.target.value })} autoComplete="new-password"/></Field>
              <Btn
                  className="btn p"
                  disabled={!u.id.trim() || !u.pwd || busy}
                  onClick={async () => {
                    const userId = u.id.trim();
                    if (users.some((x) => x.id.toLowerCase() === userId.toLowerCase() && x.role === u.role)) {
                      toast('This User ID already exists with this role');
                      return;
                    }
                    setBusy(true);
                    try {
                      await post(API_ENDPOINTS.CREATEUSER, { name: userId, roleKey: u.role, place: u.place.trim(), password: u.pwd });
                      setU({ id: '', role: 'Manager', place: '', pwd: '' });
                      toast('User added');
                      await loadUsers();
                    } catch (e) {
                      toast(apiError(e, 'The user could not be added.'));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Add user
                </Btn>
            </div>
          </Block>
        </div>
      )}

      {tab === 'perms' && (
        <Block className="card"><H2>Role permissions</H2>
          <div className="scroll"><Tbl>
            <THead><Tr><Th>Function</Th>{Object.keys(PERMS0).map((r) => <Th key={r} style={{ textAlign: 'center' }}>{r}</Th>)}</Tr></THead>
            <TBody>{FUNCTIONS.map((f, fi) => <Tr key={f}><Td>{f}</Td>{Object.keys(PERMS0).map((r) => (
              <Td key={r} style={{ textAlign: 'center' }}><Inp type="checkbox" aria-label={r + ' ' + f} checked={(perms[r] || [])[fi] === '1'} onChange={(e) => { const v = e.target.checked; update((s) => { s.perms = s.perms || JSON.parse(JSON.stringify(PERMS0)); s.perms[r][fi] = v ? '1' : '0'; }); }} /></Td>))}</Tr>)}</TBody>
          </Tbl></div>
          <P className="small">Granular role-based access. Each user logs in with their own role.</P>
        </Block>
      )}

      {tab === 'deleg' && (
        <div className="grid g2">
          <Block className="card"><H2>Delegate powers</H2>
            <div className="grid g2">
              <Field label="From role"><Select value={d.from} onChange={(v) => setD({ ...d, from: v })} options={ROLES.slice(0, OFFICER_COUNT).map((r) => [r[0], r[1]])} /></Field>
              <Field label="To role"><Select value={d.to} onChange={(v) => setD({ ...d, to: v })} options={ROLES.slice(0, OFFICER_COUNT).map((r) => [r[0], r[1]])} /></Field>
              <Field label="From date"><Inp type="date" value={d.fromDate} onChange={(e) => setD({ ...d, fromDate: e.target.value })} /></Field>
              <Field label="To date" req><Inp type="date" value={d.toDate} onChange={(e) => setD({ ...d, toDate: e.target.value })} /></Field>
            </div>
            <Field label="Reason" style={{ marginTop: 10 }}><Inp type="text" value={d.reason} onChange={(e) => setD({ ...d, reason: e.target.value })} placeholder="e.g. officer on leave" /></Field>
            <Btn className="btn p" style={{ marginTop: 10 }} disabled={!d.toDate || d.from === d.to} onClick={() => { update((s) => { s.delegations = [...(s.delegations || []), { ...d }]; }); toast(d.from + ' duties delegated to ' + d.to); }}>Save delegation</Btn>
          </Block>
          <Block className="card"><H2>Active delegations</H2>
            {(S.delegations || []).length ? <Tbl><TBody>{S.delegations.map((x, i) => <Tr key={i}><Td>{x.from} → <b>{x.to}</b></Td><Td>{x.fromDate} to {x.toDate}</Td><Td className="small">{x.reason}</Td><Td><Btn className="btn sm" onClick={() => update((s) => { s.delegations.splice(i, 1); })}>Revoke</Btn></Td></Tr>)}</TBody></Tbl> : <P className="small">No delegations. While a delegation is active, the delegate sees the other role's pending items too.</P>}
          </Block>
        </div>
      )}

      {tab === 'time' && (
        <Block className="card"><H2>Approval time limits (days per level)</H2>
          <div className="scroll"><Tbl><THead><Tr><Th>Step</Th><Th>Held by</Th><Th className="n">Time limit (days)</Th></Tr></THead>
            <TBody>{STEPS.map((s, i) => i === 0 ? null : <Tr key={i} className="click" onClick={(ev) => { if (!ev.target.closest('input')) stepDrill(i); }}><Td>{s.t}</Td><Td>{s.r}</Td><Td className="n"><Inp type="number" min="1" value={times[i]} style={{ width: 80, textAlign: 'right' }} onChange={(e) => { const v = +e.target.value; update((x) => { x.timeLimits = [...(x.timeLimits || TIME0)]; x.timeLimits[i] = v; }); }} /></Td></Tr>)}</TBody></Tbl></div>
          <P className="small">Items held longer than the limit appear as overdue in the notification centre and in the ageing report.</P>
        </Block>
      )}

      {tab === 'stat' && (
        <Block className="card"><H2>Statutory additions</H2>
          <div className="scroll"><Tbl><THead><Tr><Th>Addition</Th><Th>Part</Th><Th className="n">%</Th><Th>Effective from</Th></Tr></THead>
            <TBody>{stat.map((s, i) => <Tr key={s.k}><Td>{s.n}</Td><Td>{s.part === 2 ? 'II – reimbursable' : 'III – LS provision'}</Td>
              <Td className="n"><Inp type="number" step="0.01" value={s.p} style={{ width: 90, textAlign: 'right' }} onChange={(e) => { const v = +e.target.value; update((x) => { x.statMaster[i].p = v; }); }} /></Td>
              <Td><Inp type="text" value={s.eff} style={{ width: 120 }} onChange={(e) => { const v = e.target.value; update((x) => { x.statMaster[i].eff = v; }); }} /></Td></Tr>)}</TBody></Tbl></div>
          <Btn className="btn p" style={{ marginTop: 10 }} onClick={() => { update((x) => { x.draft.stat = x.statMaster.map((y) => ({ ...y })); }); toast('Applied to the current draft estimate'); }}>Apply to the current draft estimate</Btn>
          <P className="small">New estimates use these values. Submitted estimates keep the values they were prepared with.</P>
        </Block>
      )}

      {tab === 'notif' && <NotifTab />}
      {tab === 'pen' && (
        <Block className="card"><H2>Penalty master (safety)</H2>
          <div className="scroll"><Tbl><THead><Tr><Th>Violation</Th><Th className="n">Amount (₹)</Th></Tr></THead>
            <TBody>{pens.map(([n, a], i) => <Tr key={n} className="click" onClick={(ev) => { if (!ev.target.closest('input')) penDrill(n); }}><Td>{n}</Td><Td className="n"><Inp type="number" value={a} style={{ width: 110, textAlign: 'right' }} onChange={(e) => { const v = +e.target.value; update((x) => { x.penaltyMaster = (x.penaltyMaster || PENALTIES).map((p) => [...p]); x.penaltyMaster[i][1] = v; }); }} /></Td></Tr>)}</TBody></Tbl></div>
          <P className="small">Sample amounts – to be replaced with HMWSSB's penalty schedule. Total configured: ₹{inr(pens.reduce((s, p) => s + p[1], 0), 0)}.</P>
        </Block>
      )}
    </>
  );
}
