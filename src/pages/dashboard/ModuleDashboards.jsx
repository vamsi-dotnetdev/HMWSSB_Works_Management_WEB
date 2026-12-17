// Dashboard content for Module II (measurement, billing, QC & SPT safety) and Module III (contract
// management, dashboards & reports). Module I keeps its own content in Dashboard.jsx.
// Every card and row opens a screen of the same module. The progress, safety, billing, payment, insight
// and deviation sections (formerly the separate Execution Dashboard page) come from ExecSections.jsx.
import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi } from '../../components/common.jsx';
import { dashboardPending, dashboardWorks, workBills, workDeviations } from './execMetrics.js';
import { stageOf, ProgressSection, SafetySection, BillingSection, MonthlySection, InsightsSection, DeviationsSection } from './ExecSections.jsx';
import { CHAINS, contractValue, openHazards, pendingChecks, qcState } from '../../lib/execution.js';
import { canOpen, execView } from '../../lib/modules.js';
import { amt } from '../../lib/format.js';
import { Block, Btn, H2, P, Section, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// where an approval chain stands: done, with an officer, or not started
function chainState(chain, step, doneText) {
  if (step >= chain.length) return doneText;
  if (step > 0) return 'With ' + chain[step][0];
  return 'Not started';
}
// name of work cut at a whole word
const short = (t, n) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n) > 0 ? t.lastIndexOf(' ', n) : n) + '…');

const eoatChain = (x) => (x.n > 1 ? CHAINS.eoatN : CHAINS.eoat1);

// execution items waiting for the logged-in officer, only those of the given module
function usePendingFor(moduleId) {
  const { S } = useStore();
  return dashboardPending(S.proposals, S.role).filter((x) => canOpen(moduleId, execView(x.label)));
}

// "Pending with you" card shared by both modules
function PendingCard({ id, list, open, role }) {
  return (
    <Section className="card w" id={id}>
      <H2>Pending with you</H2>
      {list.length ? (
        <div className="scroll"><Tbl><TBody>
          {list.map((x, i) => (
            <Tr key={i} className="click" onClick={() => open(x.p.id, execView(x.label))}>
              <Td><b>{x.label}</b><br /><span className="small">{x.p.id} · {short(x.p.name, 60)}</span></Td>
            </Tr>
          ))}
        </TBody></Tbl></div>
      ) : <P className="small">Nothing waiting for {role} in this module. Log in with another role to see that officer’s queue.</P>}
    </Section>
  );
}

// ---------------- Module II ----------------
export function Module2Dashboard({ go }) {
  const { S, update } = useStore();
  const { works, ex } = dashboardWorks(S.proposals);
  const open = (id, v) => { update((s) => { s.execSel = id; }); go(v); };
  const mine = usePendingFor('m2');
  const checks = ex.reduce((a, p) => { const c = pendingChecks(p); return { dgm: a.dgm + c.dgm, gm: a.gm + c.gm, cgm: a.cgm + c.cgm }; }, { dgm: 0, gm: 0, cgm: 0 });
  const bills = ex.flatMap(workBills);
  const inAppr = bills.filter((x) => x.b.step < CHAINS.bill.length);
  const paid = bills.filter((x) => x.b.step >= CHAINS.bill.length);
  const tests = ex.flatMap((p) => p.exec.qc);
  const failed = ex.reduce((n, p) => n + qcState(p).failed.length, 0);
  const hz = ex.reduce((n, p) => n + openHazards(p).length, 0);
  const count = (st) => works.filter((p) => stageOf(p) === st).length;

  return (
    <>
      <div className="kpis">
        <Kpi k="k6" icon="inbox" label="Pending with you" value={mine.length} small={'Logged in as ' + S.role} onClick={() => document.getElementById('m2Pend')?.scrollIntoView({ behavior: 'smooth' })} />
        <Kpi k="k1" icon="pipe" label="Works under execution" value={count('In progress')} small={count('Completed') + ' completed · ' + count('Not started') + ' not started'} onClick={() => document.getElementById('m2Progress')?.scrollIntoView({ behavior: 'smooth' })} />
        <Kpi k="k2" icon="pen" label="Measurements to check" value={checks.dgm + checks.gm + checks.cgm} small={`DGM ${checks.dgm} · GM test ${checks.gm} · CGM super ${checks.cgm}`} onClick={() => go('embook')} />
        <Kpi k="k4" icon="doc" label="Bills in approval" value={inAppr.length} small={amt(inAppr.reduce((s, x) => s + x.c.net, 0)) + ' net · ' + paid.length + ' paid'} onClick={() => go('bills')} />
        <Kpi k="k3" icon="gavel" label="Quality tests" value={tests.length} small={failed ? failed + ' failed – retest needed' : 'No failed tests'} onClick={() => go('qc')} />
        <Kpi k="k5" icon="shield" label="Open safety hazards" value={hz} small={hz ? 'Measurements blocked until resolved' : 'All sites compliant'} onClick={() => go('safety')} />
      </div>

      <div className="grid g2">
        <ProgressSection go={go} id="m2Progress" />
        <PendingCard id="m2Pend" list={mine} open={open} role={S.role} />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <SafetySection go={go} />
        <MonthlySection go={go} />
      </div>
      <div style={{ marginTop: 14 }}><BillingSection go={go} /></div>
      <div style={{ marginTop: 14 }}><InsightsSection go={go} /></div>
    </>
  );
}

// ---------------- Module III ----------------
export function Module3Dashboard({ go }) {
  const { S, update } = useStore();
  const { ex } = dashboardWorks(S.proposals);
  const open = (id, v) => { update((s) => { s.execSel = id; }); go(v); };
  const mine = usePendingFor('m3');
  const wkDone = ex.filter((p) => p.exec.wk.step >= CHAINS.wk.length).length;
  const wkOpen = ex.filter((p) => p.exec.wk.step > 0 && p.exec.wk.step < CHAINS.wk.length).length;
  const devBeyond = ex.filter((p) => workDeviations(p).some((r) => r.flag));
  const devDone = ex.filter((p) => p.exec.dev.step >= CHAINS.dev.length).length;
  const eoats = ex.flatMap((p) => p.exec.eoat);
  const eoatOpen = eoats.filter((x) => x.step < eoatChain(x).length);
  const paDone = ex.filter((p) => p.exec.pa.step >= CHAINS.pa.length).length;
  const paOpen = ex.filter((p) => p.exec.pa.step > 0 && p.exec.pa.step < CHAINS.pa.length).length;
  const closed = ex.filter((p) => p.exec.slip.step >= CHAINS.slip.length || p.exec.closed).length;
  const slipOpen = ex.filter((p) => p.exec.slip.step > 0 && p.exec.slip.step < CHAINS.slip.length).length;
  const eoatText = (p) => { const o = p.exec.eoat.filter((x) => x.step < eoatChain(x).length); return o.length ? o.map((x) => x.no).join(', ') + ' pending' : p.exec.eoat.length ? p.exec.eoat.length + ' approved' : '—'; };

  return (
    <>
      <div className="kpis">
        <Kpi k="k6" icon="inbox" label="Pending with you" value={mine.length} small={'Logged in as ' + S.role} onClick={() => document.getElementById('m3Pend')?.scrollIntoView({ behavior: 'smooth' })} />
        <Kpi k="k1" icon="doc" label="Working estimates" value={wkDone} small={wkOpen + ' in approval · ' + ex.length + ' works'} onClick={() => go('working')} />
        <Kpi k="k2" icon="pen" label="Deviations beyond 10%" value={devBeyond.length} small={devDone + ' statement(s) approved'} onClick={() => go('deviation')} />
        <Kpi k="k4" icon="gavel" label="Extensions of time (EOAT)" value={eoatOpen.length} small={(eoats.length - eoatOpen.length) + ' approved · ' + eoatOpen.length + ' pending'} onClick={() => go('eoat')} />
        <Kpi k="k3" icon="shield" label="Price adjustment" value={paDone} small={paOpen + ' in approval'} onClick={() => go('price')} />
        <Kpi k="k5" icon="pipe" label="Works completed" value={closed} small={slipOpen + ' work slip(s) in approval'} onClick={() => go('workslip')} />
      </div>

      <Section className="card w">
        <H2>Contract status by work</H2>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Work</Th><Th className="n">Contract value</Th><Th>Working estimate</Th><Th>Deviation</Th><Th>EOAT</Th><Th>Price adjustment</Th><Th>Completion</Th></Tr></THead>
          <TBody>
            {ex.map((p) => {
              const e = p.exec;
              return (
                <Tr key={p.id} className="click" onClick={() => open(p.id, 'working')} title="Opens the working estimate of this work">
                  <Td><b>{p.id}</b><br /><span className="small">{short(p.name, 60)}</span></Td>
                  <Td className="n">{amt(contractValue(p))}</Td>
                  <Td className="small">{chainState(CHAINS.wk, e.wk.step, 'Approved')}</Td>
                  <Td className="small">{e.dev.step > 0 ? chainState(CHAINS.dev, e.dev.step, 'Approved') : workDeviations(p).some((r) => r.flag) ? 'Not submitted' : '—'}</Td>
                  <Td className="small">{eoatText(p)}</Td>
                  <Td className="small">{chainState(CHAINS.pa, e.pa.step, 'Approved')}</Td>
                  <Td className="small">{e.closed || e.slip.step >= CHAINS.slip.length ? 'Work closed' : chainState(CHAINS.slip, e.slip.step, 'Work closed')}</Td>
                </Tr>
              );
            })}
          </TBody>
        </Tbl></div>
        {!ex.length && <P className="small">No work is under execution yet.</P>}
      </Section>

      <div className="grid g2" style={{ marginTop: 14 }}>
        <PendingCard id="m3Pend" list={mine} open={open} role={S.role} />
        <Section className="card w">
          <H2>Reports and registers</H2>
          <P className="small" style={{ marginTop: 0 }}>AS / TS register, ageing of approvals, estimate value by head and budget monitoring.</P>
          <Block className="row">
            <Btn className="btn" onClick={() => go('reports')}>Open Reports &amp; Registers</Btn>
          </Block>
        </Section>
      </div>
      <div style={{ marginTop: 14 }}><DeviationsSection go={go} /></div>
      <div style={{ marginTop: 14 }}><InsightsSection go={go} /></div>
    </>
  );
}
