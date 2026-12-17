// Executive Dashboard: key numbers (proposals by stage, pending with you, sanctions, tenders, agreements),
// charts by head of account, and the list of items waiting for the logged-in officer. Every box is clickable.
import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, StatusTag } from '../../components/common.jsx';
import { HEADS, GROUPS, GCOL, HCOL, STEPS, stageGroup } from '../../lib/constants.js';
import { totalOf } from '../../lib/estimate.js';
import { pendingFor, stepRole, ownProposals } from '../../lib/workflow.js';
import { amt } from '../../lib/format.js';
import { rolesFor } from '../../lib/notify.js';
import scenery from '../../assets/login-scenery.jpg';
import { MODULES, moduleById } from '../../lib/modules.js';
import { Module2Dashboard, Module3Dashboard } from './ModuleDashboards.jsx';
import { Block, Btn, H1, H2, H3, P, Section, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// Banner background: the same sky, city & treatment-plant scenery and wave as the login page
function HeroBg() {
  return (
    <>
      <img className="hero-scene" src={scenery} alt="" />
      <svg className="hero-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40C300 10 600 60 900 80s400 20 540 0V120H0z" fill="#2f86e0" opacity=".85" />
        <path d="M0 70C320 45 620 95 940 105s380 0 500-12V120H0z" fill="#0a3c8f" />
      </svg>
    </>
  );
}

// Module I, II, III selector in the banner. The choice is saved and changes the side menu, the cards
// below, the notifications and the header subtitle.
function ModuleSelector() {
  const { S, selectModule } = useStore();
  return (
    <div className="modsel" role="group" aria-label="Choose module">
      {MODULES.map((m) => (
        <Btn key={m.id} className={'btn' + (S.module === m.id ? ' p' : '')} data-act="module" data-m={m.id} aria-pressed={S.module === m.id}
          onClick={() => selectModule(m.id)} title={m.scope}>
          <b>{m.name}</b><small>{m.title}</small>
        </Btn>
      ))}
    </div>
  );
}

export default function Dashboard({ go }) {
  const { S } = useStore();
  const mod = moduleById(S.module);
  return (
    <>
      <Section className="hero">
        <HeroBg />
        <div className="in">
          <H1>Works Management</H1>
          <div className="tag2">Digital works management for HMWSSB's water &amp; sewerage network</div>
          <P>{mod.intro}</P>
          <ModuleSelector />
        </div>
      </Section>
      <H2>Executive Dashboard – {mod.name}</H2>
      {mod.id === 'm1' && <Module1Dashboard go={go} />}
      {mod.id === 'm2' && <Module2Dashboard go={go} />}
      {mod.id === 'm3' && <Module3Dashboard go={go} />}
    </>
  );
}

// Module I: proposals, approvals, AS / TS, tendering and agreements (all works by head and stage)
function Module1Dashboard({ go }) {
  const { S, update } = useStore();
  const ps = ownProposals(S.proposals).filter((p) => !p.rejected);
  const pend = rolesFor(S).flatMap((r) => pendingFor(S.proposals, r));
  const inAppr = ps.filter((p) => p.step > 0 && p.step <= 8);
  const asVal = ps.filter((p) => p.step > 9).reduce((s, p) => s + totalOf(p), 0);
  const tend = ps.filter((p) => p.step >= 11 && p.step < 15);
  const byGrp = GROUPS.map((g) => ps.filter((p) => stageGroup(p.step) === g).length);
  const mx = Math.max(...byGrp, 1);
  const open = (id) => { update((s) => { s.sel = id; }); go('workflow'); };
  // open the proposals list filtered to one stage
  const stageList = (grp) => { update((s) => { s.filt = { head: '', grp, q: '' }; }); go('proposals'); };
  const recent = ps.flatMap((p) => p.hist.map((h) => ({ ...h, p }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);

  return (
    <>
      <div className="kpis">
        <Kpi k="k6" icon="inbox" label="Pending with you" value={pend.length} small={'Logged in as ' + S.role} onClick={() => go('pending')} />
        <Kpi k="k1" icon="doc" label="Under approval" value={inAppr.length} small={amt(inAppr.reduce((s, p) => s + totalOf(p), 0)) + ' estimated'} onClick={() => stageList('Under approval')} />
        <Kpi k="k2" icon="shield" label="Administrative sanction" value={amt(asVal)} small={ps.filter((p) => p.step > 9).length + ' works sanctioned'} onClick={() => stageList('AS / TS')} />
        <Kpi k="k3" icon="pen" label="Technical sanction" value={ps.filter((p) => p.step > 10).length} small="Estimates frozen for BOQ" onClick={() => go('tenders')} />
        <Kpi k="k4" icon="gavel" label="In tendering" value={tend.length} small="BOQ · tender · LOA · Schedule A" onClick={() => go('tenders')} />
        <Kpi k="k5" icon="pipe" label="Agreements concluded" value={ps.filter((p) => p.step >= 15).length} small="Ready for e-MBook" onClick={() => go('agreements')} />
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <Section className="card w">
          <H2>Heads of works</H2>
          <div className="heads">
            {HEADS.map((h, hi) => {
              const hp = ps.filter((p) => p.head === h);
              const v = hp.reduce((s, p) => s + totalOf(p), 0);
              const mine = hp.filter((p) => stepRole(p, p.step) === S.role && p.step < 15).length;
              return (
                <Btn key={h} className="head" style={{ '--c': HCOL[hi % 6] }} onClick={() => { update((s) => { s.filt = { head: h, grp: '', q: '' }; }); go('proposals'); }}>
                  <b>{h}</b>
                  <span className="small">{hp.length} proposal{hp.length === 1 ? '' : 's'}{hp.length ? ' · ' + amt(v) : ''}</span>
                  <div className="bar">
                    {GROUPS.map((g, i) => { const c = hp.filter((p) => stageGroup(p.step) === g).length; return c ? <span key={g} title={g + ': ' + c} onClick={(e) => { e.stopPropagation(); update((s) => { s.filt = { head: h, grp: g, q: '' }; }); go('proposals'); }} style={{ width: (c / hp.length) * 100 + '%', background: GCOL[i] }} /> : null; })}
                  </div>
                  <span className="small">{mine ? 'Action pending with you' : hp.length ? hp.filter((p) => p.step > 9).length + ' sanctioned' : 'No proposals yet'}</span>
                </Btn>
              );
            })}
          </div>
          <Block className="row small" style={{ marginTop: 10 }}>
            {GROUPS.map((g, i) => <span key={g} className="drillable" onClick={() => stageList(g)}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: GCOL[i], marginRight: 4 }} />{g}</span>)}
          </Block>
        </Section>
        <Section className="card w">
          <H2>Pending with you</H2>
          {pend.length ? (
            <div className="scroll"><Tbl><TBody>
              {pend.map((p) => <Tr key={p.id} className="click" onClick={() => open(p.id)}><Td><b>{p.id}</b><br /><span className="small">{p.name}</span></Td><Td><StatusTag p={p} /></Td></Tr>)}
            </TBody></Tbl></div>
          ) : <P className="small">Nothing waiting for {S.role}. Log in with another role to see that officer’s queue.</P>}
          <H3 style={{ marginTop: 18 }}>Where proposals stand</H3>
          <div className="bars">
            {GROUPS.map((g, i) => <div key={g} className="r drillable" onClick={() => stageList(g)} title="Click to see these proposals"><span>{g}</span><div className="t" style={{ width: (byGrp[i] / mx) * 100 + '%', background: GCOL[i] }} /><b>{byGrp[i]}</b></div>)}
          </div>
        </Section>
      </div>

      <Section className="card w" style={{ marginTop: 14 }}>
        <H2>Recent activity</H2>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>When</Th><Th>Proposal</Th><Th>Action</Th><Th>By</Th></Tr></THead>
          <TBody>
            {recent.map((h, i) => (
              <Tr key={i} className="click" onClick={() => open(h.p.id)}>
                <Td className="n">{h.at}</Td><Td>{h.p.id}<br /><span className="small">{STEPS[h.s].t}</span></Td>
                <Td>{h.act}{h.dsc && <> <span className="dsc">✔ DSC</span></>}</Td><Td>{h.by}</Td>
              </Tr>
            ))}
          </TBody>
        </Tbl></div>
      </Section>
    </>
  );
}
