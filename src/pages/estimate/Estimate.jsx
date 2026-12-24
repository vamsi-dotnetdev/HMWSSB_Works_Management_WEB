// Proposal estimate – 8-step wizard

import React from 'react';
import { useStore } from '../../state/store.jsx';
import { EST_STEPS } from '../../lib/constants.js';
import { genAbs } from '../../lib/estimate.js';
import { noteRoute } from '../../lib/workflow.js';
import { rs } from '../../lib/format.js';
import { Select } from '../../components/common.jsx';
import WorkDetails from './WorkDetails.jsx';
import GisLocation from './GisLocation.jsx';
import DetailedEstimate from './DetailedEstimate.jsx';
import WorkReport from './WorkReport.jsx';
import { downloadEstimatePDF } from '../../lib/estimatePdf.js';
import AbstractStep from './AbstractStep.jsx';
import SeigniorageStep from './SeigniorageStep.jsx';
import GeneralAbstract from './GeneralAbstract.jsx';
import DocumentsSubmit from './DocumentsSubmit.jsx';
import { recalc } from '../../lib/formula.js';
import { allWarnings } from '../../lib/rates.js';
import { checks, statusOf } from '../../lib/workflow.js';
import { newDraft } from '../../lib/seed.js';
import { Block, Btn, H1, Lbl, P } from '../../components/ui/index.jsx';


const STEP_COMPONENTS = [WorkDetails, WorkReport, DetailedEstimate, AbstractStep, GeneralAbstract, SeigniorageStep, GisLocation, DocumentsSubmit];

// Steps whose whole content is locked in read-only mode (the detailed estimate locks its own editing parts)
const LOCK = { 0: 1, 4: 1, 7: 1 };

export default function Estimate({ go }) {
  const { S, update, toast } = useStore();
  // the page edits the new draft, or opens a submitted proposal (S.estOpen) – read-only unless it is back
  // with the Manager (returned or withdrawn); only the Manager (Level 1) prepares and corrects estimates
  const opened = S.estOpen ? S.proposals.find((x) => x.id === S.estOpen) || null : null;
  const missing = !!S.estOpen && !opened;
  const p = opened || S.draft;
  const isMgr = S.role === 'Manager';
  // a proposal is open for correction only when it is back with the Manager (returned or withdrawn)
  const correctable = (x, role) => !!x && role === 'Manager' && x.step === 0 && !x.rejected && !!(x.returned || x.withdrawn);
  const ro = opened ? !correctable(opened, S.role) : !isMgr;
  const g = genAbs(p);
  const lastStep = EST_STEPS.length - 1;
  const st = Math.max(0, Math.min(S.estStep || 0, lastStep));
  const upd = (fn) => {
    if (ro) { toast('This estimate is read-only for you'); return; }
    update((s) => {
      // check again against the current state before saving
      if (s.estOpen) { const t = s.proposals.find((x) => x.id === s.estOpen); if (!correctable(t, s.role)) return; fn(t, s); recalc(t); t.revised = new Date().toISOString().slice(0, 16).replace('T', ' '); return; }
      if (s.role !== 'Manager') return;
      fn(s.draft, s); recalc(s.draft);
    });
  };
  const setStep = (i) => {
    update((s) => { s.estStep = i; });
    window.scrollTo(0, 0);
  };
  const next = () => { if (st < lastStep) setStep(st + 1); };
  const Step = STEP_COMPONENTS[st] || STEP_COMPONENTS[0];
  const warns = allWarnings(p);
  const ok = checks(p).ok;
  // Alt + → / Alt + ← move between the steps
  React.useEffect(() => {
    const k = (e) => { if (!e.altKey) return; if (e.key === 'ArrowRight' && st < 7) { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' && st > 0) { e.preventDefault(); setStep(st - 1); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (missing) {
    return (
      <Block className="card">
        <H1>Estimate not found</H1>
        <P>The selected proposal is no longer available.</P>
        <Btn className="btn" onClick={() => go('workflow')}>Back to Approvals &amp; Sanctions</Btn>{' '}
        <Btn className="btn" onClick={() => update((s) => { s.estOpen = null; s.estStep = 0; })}>Open new estimate</Btn>
      </Block>
    );
  }
  const badge = (i) => {
    if (i === 2) return <><span className="cnt">{p.lines.length}</span>{warns.some((w) => w.k) && <span className="wbad" title="Rate warnings">⚠</span>}</>;
    if (i === 0 && warns.some((w) => !w.k)) return <span className="wbad" title="Price date / SoR warnings">⚠</span>;
    if (i === 7) return ok ? <span className="cnt" title="All checks passed">✓</span> : <span className="wbad" title="Checks pending">!</span>;
    return null;
  };

  return (
    <>
      <div className="ph">
        <div><H1>{opened ? <><span>Proposal Estimate</span>{' – ' + opened.id}</> : 'New Proposal Estimate'}</H1><P className="sub">{p.sor && p.month ? `Prepared on SoR ${p.sor} and monthly rates of ${p.month}. Rates are fetched from the masters and cannot be typed in.` : 'Choose the SoR year, price date and monthly rates in Work details. Rates are fetched from the masters and cannot be typed in.'}{p.pd ? <> <span>{'Price date ' + p.pd + '.'}</span></> : null}</P></div>
        <Block className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 8, maxWidth: '100%' }}>
          {!opened && <Lbl className="f" style={{ minWidth: 240 }}>Start from an existing proposal
            <Select
              id="copyFrom"
              value=""
              onChange={(id) => {
                if (!id) return;

                update((s) => {
                  const src = s.proposals.find((proposal) => proposal.id === id);
                  if (!src) return;

                  const fields = [
                    'name', 'head', 'type', 'workReport', 'region', 'zone', 'circle',
                    'division', 'sub', 'section', 'mcc', 'just', 'sor', 'month',
                    'lines', 'ls', 'round', 'lead',
                  ];

                  fields.forEach((field) => {
                    if (src[field] !== undefined) {
                      s.draft[field] = structuredClone(src[field]);
                    }
                  });

                  s.draft.proposalType = src.proposalType ?? '';
                  s.draft.name = 'Copy of ' + src.name;
                  s.draft.leadSigned = false;
                  s.draft.gis = { pts: [], assets: [] };
                  s.draft.reached = 0;
                  s.estStep = 0;
                });
              }}
              options={[
                ['', 'Choose a proposal to copy…'],
                ...S.proposals
                  .filter((proposal) => !proposal.sample)
                  .map((proposal) => [
                    proposal.id,
                    `${proposal.id} (${proposal.proposalType || 'Unspecified'})`,
                  ]),
              ]}
            />
          </Lbl>}
          {!opened && isMgr && <Btn className="btn" onClick={() => { if (!window.confirm('Clear this estimate and start a new one from the beginning?')) return; update((s) => { s.draft = newDraft(); s.draft.stat = (s.statMaster || s.draft.stat).map((x) => ({ ...x })); s.estStep = 0; }); window.scrollTo(0, 0); }}>Clear &amp; start fresh</Btn>}
          <Btn className="btn" onClick={async () => {
            try { if (!await downloadEstimatePDF(p)) toast('PDF download unavailable'); }
            catch { toast('Could not generate the PDF'); }
          }}>Download PDF</Btn>
        </Block>
      </div>
      {(opened || ro) && (
        <Block className={'note ro-banner ' + (ro ? 'i' : 'ok')} style={{ marginBottom: 12 }}>
          <span>{opened ? <><b>{opened.id}</b> · {statusOf(opened)} · </> : null}
            {ro ? (opened ? (opened.step === 0 && !isMgr ? <><span>Back with the Manager for correction – read-only for</span>{' ' + S.role + '.'}</> : 'Submitted estimates are read-only. The Manager can correct it only after it is returned, or by withdrawing it before the DGM acts.') : <><span>Only the Manager (Level 1) prepares estimates – read-only for</span>{' ' + S.role + '.'}</>)
              : 'Returned / withdrawn for correction – you can edit it. Re-submit from Approvals & Sanctions; every change is saved with the time of revision.'}</span>
          {opened && <span className="row" style={{ gap: 6 }}><Btn className="btn sm" onClick={() => { update((s) => { s.sel = opened.id; }); go('workflow'); }}>Open in Approvals &amp; Sanctions</Btn><Btn className="btn sm" onClick={() => update((s) => { s.estOpen = null; s.estStep = 0; })}>Back to my new estimate</Btn></span>}
        </Block>
      )}
      <div className="sumbar">
        <div className="drillable" title="Open the General Abstract" onClick={() => setStep(4)}><small>Estimate value (General Abstract)</small><b id="sbTot">{rs(g.total)}</b></div>
        <div className="drillable" title="Open the Abstract estimate" onClick={() => setStep(3)}><small>Part I – works</small><b style={{ fontSize: 17 }}>{rs(g.part1)}</b></div>
        <div><small>Approval of note by</small><b style={{ fontSize: 17 }}>{noteRoute(g.total)}</b></div>
       <div><small>Tender template</small><b style={{ fontSize: 15 }}>{!g.total ? '—' : g.total <= 5e6 ? 'Up to ₹50 lakh' : 'Above ₹50 lakh'}</b></div>
        <div className="drillable" title="Open the Detailed estimate" onClick={() => setStep(2)}><small>Items</small><b style={{ fontSize: 17 }}>{p.lines.length} lines</b></div>
      </div>
      <div className="steps">
        {EST_STEPS.map((s, i) => (
          <Btn key={s} className={i === st ? 'on' : ''} aria-current={i === st ? 'step' : undefined} data-act="estStep" data-i={i} onClick={() => setStep(i)}><em>{i + 1}</em>{s}{badge(i)}</Btn>
        ))}
      </div>
      {LOCK[st] && ro
        ? <fieldset disabled className="plain"><Step key={S.estOpen || 'DRAFT'} p={p} g={g} upd={upd} setStep={setStep} go={go} ro={ro} /></fieldset>
        : <Step key={S.estOpen || 'DRAFT'} p={p} g={g} upd={upd} setStep={setStep} go={go} ro={ro} />}
      <Block className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
        {st > 0 ? <Btn className="btn" data-act="estStep" data-i={st - 1} onClick={() => setStep(st - 1)}>← {EST_STEPS[st - 1]}</Btn> : <span />}
        {st === 2 && !ro && <Btn className="btn" onClick={() => setStep(6)}>Generate items from GIS</Btn>}
        {st < lastStep && <Btn className="btn p" data-act="estStep" data-i={st + 1} onClick={next}>{EST_STEPS[st + 1]} →</Btn>}
      </Block>
    </>
  );
}