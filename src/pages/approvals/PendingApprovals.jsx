// My Pending Approvals – one queue of every proposal waiting for the logged-in officer
// (own role + roles delegated to them), with days pending against the approval time limit,
// returned proposals, and what this officer signed recently.

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, StatusTag, Exportable } from '../../components/common.jsx';
import { STEPS, GROUPS, stageGroup } from '../../lib/constants.js';
import { pendingFor, ownProposals, stepVerb } from '../../lib/workflow.js';
import { rolesFor } from '../../lib/notify.js';
import { totalOf } from '../../lib/estimate.js';
import { TIME0 } from '../../lib/masters.js';
import { amt } from '../../lib/format.js';
import { Block, Btn, H1, H2, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const daysSince = (at) => (at ? Math.max(0, Math.round((Date.now() - new Date(String(at).replace(' ', 'T'))) / 864e5)) : 0);
const lastAt = (p) => { const h = p.hist || []; return h.length ? h[h.length - 1].at : ''; };

export default function PendingApprovals({ go }) {
  const { S, update } = useStore();
  const [grp, setGrp] = useState('');
  const roles = rolesFor(S);
  const limits = S.timeLimits || TIME0;
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };

  // every pending proposal for each role this officer acts for (a proposal is listed once)
  const seen = new Set();
  const rows = roles.flatMap((r) => pendingFor(S.proposals, r).map((p) => ({ p, role: r }))).filter((x) => !seen.has(x.p.id) && seen.add(x.p.id))
    .map(({ p, role }) => {
      const days = daysSince(lastAt(p));
      const lim = limits[p.step] || 0;
      return { p, role, days, lim, over: lim > 0 && days > lim, value: totalOf(p), delegated: role !== S.role };
    })
    .sort((a, b) => (b.over - a.over) || (b.days - a.days));
  const shown = rows.filter((x) => !grp || stageGroup(x.p.step) === grp);
  const returned = rows.filter((x) => x.p.returned);
  const overdue = rows.filter((x) => x.over);

  // what this officer signed in the last 30 days
  const done = ownProposals(S.proposals).flatMap((p) => (p.hist || []).filter((h) => roles.includes(h.by) && daysSince(h.at) <= 30).map((h) => ({ p, h })))
    .sort((a, b) => String(b.h.at).localeCompare(String(a.h.at))).slice(0, 15);

  return (
    <>
      <H1>My Pending Approvals</H1>
      <P className="sub">Everything waiting for your signature in one list – estimates to review, sanctions to accord, tenders, LOA, Schedule A and agreements. Click a row to open it in Approvals &amp; Sanctions and act on it.</P>
      <div className="kpis">
        <Kpi k="k6" icon="inbox" label="Pending with you" value={rows.length} small={'Acting as ' + roles.join(', ')} />
        <Kpi k="k1" icon="doc" label="Overdue" value={overdue.length} small="Past the approval time limit" />
        <Kpi k="k4" icon="pen" label="Returned for correction" value={returned.length} small="Waiting for the Manager" />
        <Kpi k="k2" icon="shield" label="Value pending" value={amt(rows.reduce((s, x) => s + x.value, 0))} small="Total estimate value" />
      </div>
      {roles.length > 1 && <Block className="note i">You are also acting for <b>{roles.slice(1).join(', ')}</b> (delegation from Administration → Delegation). Their items are marked “Delegated”.</Block>}

      <Section className="card w">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0, padding: 0, border: 0 }}>Waiting for you</H2>
          <Block className="row">
            <Btn className={'btn sm' + (grp === '' ? ' a' : '')} onClick={() => setGrp('')}>All ({rows.length})</Btn>
            {GROUPS.map((g) => { const c = rows.filter((x) => stageGroup(x.p.step) === g).length; return c ? <Btn key={g} className={'btn sm' + (grp === g ? ' a' : '')} onClick={() => setGrp(g)}>{g} ({c})</Btn> : null; })}
          </Block>
        </Block>
        {shown.length ? (
          <Exportable name="my-pending-approvals"><div className="scroll"><Tbl>
            <THead><Tr><Th>Proposal</Th><Th>Name of work</Th><Th>Action needed</Th><Th>Status</Th><Th className="n">Value</Th><Th className="n">Days pending</Th><Th></Th></Tr></THead>
            <TBody>{shown.map(({ p, role, days, lim, over, value, delegated }) => (
              <Tr key={p.id} className="click" onClick={() => open(p.id)}>
                <Td><b>{p.id}</b></Td>
                <Td>{p.name}</Td>
                <Td>{p.step === 0 ? 'Correct and re-submit' : stepVerb(p.step)} <span className="small">– {STEPS[p.step].t}</span>{delegated && <> <Tag className="tag acc">Delegated ({role})</Tag></>}</Td>
                <Td><StatusTag p={p} /></Td>
                <Td className="n">{amt(value)}</Td>
                <Td className="n">{days}{lim ? ' / ' + lim : ''} {over ? <Tag className="tag warn">Overdue</Tag> : null}</Td>
                <Td><Btn className="btn sm a" onClick={(e) => { e.stopPropagation(); open(p.id); }}>Open</Btn></Td>
              </Tr>
            ))}</TBody>
          </Tbl></div></Exportable>
        ) : (
          <Block className="note ok" style={{ marginTop: 12 }}>Nothing is waiting for {roles.join(' / ')}. {S.role === 'Manager' ? 'Create a new estimate to start a proposal.' : 'Log in with another role to see that officer’s queue.'}
            {S.role === 'Manager' && <> <Btn className="btn sm" onClick={() => { update((s) => { s.estOpen = null; s.estStep = 0; }); go('estimate'); }}>+ New estimate</Btn></>}
          </Block>
        )}
        <P className="small" style={{ marginTop: 8 }}>Days pending = days since the proposal reached you / time limit for this step (Administration → Approval time limits).</P>
      </Section>

      <Section className="card w" style={{ marginTop: 14 }}>
        <H2>Signed by you in the last 30 days</H2>
        {done.length ? (
          <div className="scroll"><Tbl>
            <THead><Tr><Th>Date</Th><Th>Proposal</Th><Th>Action</Th><Th>Remarks</Th><Th>Now</Th></Tr></THead>
            <TBody>{done.map(({ p, h }, i) => (
              <Tr key={i} className="click" onClick={() => open(p.id)}><Td>{h.at}</Td><Td><b>{p.id}</b><br /><span className="small">{p.name}</span></Td><Td>{h.act} <span className="small">({h.by})</span></Td><Td>{h.rem || '—'}</Td><Td><StatusTag p={p} /></Td></Tr>
            ))}</TBody>
          </Tbl></div>
        ) : <P className="small">No approvals signed by you in the last 30 days.</P>}
      </Section>
    </>
  );
}
