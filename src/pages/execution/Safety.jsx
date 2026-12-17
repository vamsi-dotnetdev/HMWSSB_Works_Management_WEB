// Safety & SPT: safety forms, hazards, incidents, penalties, SLA – plus a preview of the Safety & QC mobile app (tender 2.2.1.1)

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork, worksInExecution, progressOf } from '../../components/ExecCommon.jsx';
import { Field, Select } from '../../components/common.jsx';
import { details } from '../../components/Drill.jsx';
import { openHazards, slaState, hasForm } from '../../lib/execution.js';
import { newExec } from '../../lib/seedExec.js';
import { inr, now, uid } from '../../lib/format.js';

import { PENALTIES as PEN0 } from '../../lib/masters.js';
import { Block, Btn, H2, H3, Inp, Lnk, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
const FORM_TYPES = ['Construction safety check', 'Ongoing safety inspection', 'Completion safety review'];
// routine inspection interval for works in progress (tender 2.2.1.2 (3) – alerts for pending / overdue inspections)
export const INSPECT_DAYS = 7;
export const daysSince = (at) => (at ? Math.floor((Date.now() - new Date(String(at).replace(' ', 'T'))) / 864e5) : 999);
export function inspectionDue(p) {
  const e = p.exec; if (!e || e.closed || !(e.emb && e.emb.step >= 3)) return null;
  const last = e.safety.forms.filter((f) => f.type !== 'Completion safety review').map((f) => f.at).sort().pop();
  const d = daysSince(last);
  return d > INSPECT_DAYS ? { d, last } : null;
}
const GEAR = ['Safety barricades (portable)', 'Reflective cones', 'Night warning lights', 'Gas detector', 'Breathing apparatus', 'Safety harness & tripod', 'Dewatering pump (standby)', 'First-aid kit'];

function PhonePreview({ p, updW }) {
  const { S, toast } = useStore();
  const [tab, setTab] = useState('works');
  const [chk, setChk] = useState({ ppe: true, barricade: true, contacts: true });
  const works = worksInExecution(S).filter((x) => x.exec);
  const nc = works.filter((x) => openHazards(x).length);
  const TabBtn = ({ k, t }) => <Btn onClick={() => setTab(k)} style={{ background: tab === k ? '#1a73e8' : '#fff', color: tab === k ? '#fff' : 'var(--ink)', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 6px', fontSize: 12, cursor: 'pointer' }}>{t}</Btn>;
  return (
    <div style={{ width: 300, maxWidth: '100%', margin: '0 auto', border: '10px solid #102a4c', borderRadius: 34, background: '#f1f7ff', overflow: 'hidden', boxShadow: '0 12px 30px #1a73e833' }} aria-label="Safety and QC mobile app preview">
      <div style={{ background: '#1a73e8', color: '#fff', padding: '14px 14px 10px' }}>
        <div className="small" style={{ color: '#d6e8ff' }}>Safety &amp; QC App · {S.role} · offline ready</div>
        <b style={{ fontSize: 16 }}>{{ works: 'Works list', form: 'Safety inspection', qr: 'Scan QR', equip: 'Equipment', alerts: 'Notifications', nav: 'Navigate' }[tab]}</b>
      </div>
      <div style={{ padding: 10, display: 'grid', gap: 8, minHeight: 330, alignContent: 'start' }}>
        {tab === 'works' && <>
          <Block className="row" style={{ gap: 6 }}><Tag className="tag">All {works.length}</Tag><Tag className="tag acc">Non-compliance {nc.length}</Tag></Block>
          {works.slice(0, 3).map((x) => (
            <div key={x.id} style={{ background: '#fff', borderRadius: 12, padding: 10, border: x.id === p.id ? '2px solid #1a73e8' : '1px solid var(--line)' }}>
              <b style={{ fontSize: 13 }}>{x.name.slice(0, 46)}…</b>
              <div className="small">{x.head} · {progressOf(x)}% · {openHazards(x).length ? 'hazard open' : 'compliant'}</div>
              <div style={{ height: 6, background: 'var(--field)', borderRadius: 3, marginTop: 6 }}><div style={{ width: progressOf(x) + '%', height: 6, borderRadius: 3, background: openHazards(x).length ? '#e4572e' : '#16a34a' }} /></div>
            </div>))}
        </>}
        {tab === 'form' && <div style={{ background: '#fff', borderRadius: 12, padding: 10 }}>
          <div className="small">{p.id} · ongoing inspection</div>
          {[['ppe', 'Workers using PPE'], ['barricade', 'Barricading & lights'], ['contacts', 'Emergency contacts board']].map(([k, t]) => <label key={k} className="small" style={{ display: 'block', margin: '6px 0' }}><Inp type="checkbox" checked={chk[k]} onChange={(e) => setChk({ ...chk, [k]: e.target.checked })} /> {t}</label>)}
          <Btn className="btn sm p" onClick={() => { updW((x) => { x.exec = x.exec || newExec(x); x.exec.safety.forms.push({ id: uid(), type: 'Ongoing safety inspection', ...chk, hazard: chk.ppe && chk.barricade ? '' : 'Non-compliance found by SPT (app)', resolved: chk.ppe && chk.barricade, at: now(), by: 'SPT' }); }); toast('Inspection synced from the SPT app'); setTab('works'); }}>Submit &amp; sync</Btn>
        </div>}
        {tab === 'qr' && <div style={{ background: '#fff', borderRadius: 12, padding: 12, textAlign: 'center' }}>
          <svg viewBox="0 0 60 60" width="110" height="110" aria-hidden="true"><rect width="60" height="60" fill="#fff" />{[...Array(64)].map((_, i) => ((i * 37) % 7 < 3 ? <rect key={i} x={(i % 8) * 7 + 2} y={Math.floor(i / 8) * 7 + 2} width="6" height="6" fill="#102a4c" /> : null))}</svg>
          <div className="small">Scanned: <b>Manhole MH-UPL-0412</b><br />linked to {p.id} · last raised 2026-09-12</div>
        </div>}
        {tab === 'equip' && <div style={{ background: '#fff', borderRadius: 12, padding: 10 }}>
          {[['Barricades (20 nos)', 'At site'], ['Dewatering pump 5 HP', openHazards(p).length ? 'Requested' : 'At site'], ['Gas detector', 'Picked up'], ['Safety harness (4)', 'At site']].map(([n, st]) => <div key={n} className="chk" style={{ padding: '6px 0' }}><Tag className={'tag ' + (st === 'Requested' ? 'warn' : 'ok')}>{st}</Tag><span className="small">{n}</span></div>)}
        </div>}
        {tab === 'alerts' && <div style={{ background: '#fff', borderRadius: 12, padding: 10 }}>
          {nc.length ? nc.map((x) => <div key={x.id} className="small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>Hazard open at {x.id}: {openHazards(x)[0].hazard}</div>) : <div className="small">No open hazards.</div>}
          <div className="small" style={{ paddingTop: 6 }}>Inspection due today: {p.id}</div>
        </div>}
        {tab === 'nav' && <div style={{ background: '#fff', borderRadius: 12, padding: 10 }}><div className="small">Route to {p.section || 'site'} – opens Google Maps with the pinned work location.</div><Lnk className="btn sm p" style={{ marginTop: 8 }} href="https://www.google.com/maps/search/?api=1&query=17.40,78.56" target="_blank" rel="noreferrer">Open in Google Maps</Lnk></div>}
        <div className="grid g3" style={{ gap: 6 }}><TabBtn k="works" t="Works" /><TabBtn k="form" t="Safety form" /><TabBtn k="qr" t="Scan QR" /><TabBtn k="equip" t="Equipment" /><TabBtn k="alerts" t="Alerts" /><TabBtn k="nav" t="Navigate" /></div>
      </div>
    </div>
  );
}

export default function Safety() {
  const { p, updW, S } = useWork();
  const { toast, setDrill } = useStore();
  const [f, setF] = useState({ type: FORM_TYPES[1], ppe: true, barricade: true, contacts: true, hazard: '', debris: false, restoration: false, flush: false });
  const [inc, setInc] = useState({ type: 'Near miss', desc: '' });
  const PENALTIES = S.penaltyMaster || PEN0;
  const [pen, setPen] = useState({ type: PEN0[0][0], reason: '' });
  const [gear, setGear] = useState({ item: GEAR[0], qty: 1, ims: '' });
  if (!p) return <WorkBar title="Safety & SPT" />;
  const e = p.exec || newExec(p);
  const sla = slaState(p);
  const hz = openHazards(p);
  const viol = e.safety.forms.filter((x) => x.hazard).length + e.safety.incidents.length;
  const rating = Math.max(1, 5 - hz.length - Math.floor(e.safety.penalties.length / 2) - (sla.over ? 1 : 0));
  const ensure = (x) => { x.exec = x.exec || newExec(x); return x.exec; };
  // drill-down behind each KPI card and form row
  const checks = (x) => (x.type === 'Completion safety review' ? `Debris ${x.debris ? '✔' : '✘'} · Restoration ${x.restoration ? '✔' : '✘'} · Manholes flush ${x.flush ? '✔' : '✘'}` : `PPE ${x.ppe ? '✔' : '✘'} · Barricading ${x.barricade ? '✔' : '✘'} · Contacts ${x.contacts ? '✔' : '✘'}`);
  const formRows = (list) => list.map((x) => ({ c: [x.type, x.at, x.by, x.hazard || 'None', x.hazard ? (x.resolved ? 'Resolved' + (x.resolvedAt ? ' ' + x.resolvedAt : '') : 'Open') : '—'], open: { fn: () => formDrill(x) } }));
  const FCOLS = [{ h: 'Form' }, { h: 'Filed' }, { h: 'By' }, { h: 'Hazard' }, { h: 'Status' }];
  const formDrill = (x) => setDrill(details(x.type + ' – ' + p.id, [['Work', p.id + ' – ' + p.name], ['Filed by', x.by], ['Filed on', x.at], ['Checks', checks(x)], ['Hazard', x.hazard || 'None'], ['Status', x.hazard ? (x.resolved ? 'Resolved' : 'Open – measurements blocked') : 'Compliant'], x.resolvedAt && ['Resolved on', x.resolvedAt], ['Routed to', x.hazard ? 'SPT, Manager, DGM (non-compliant)' : 'SPT, Manager']], { page: { jump: 'sfForms', label: 'Go to safety forms' } }));
  const kHaz = () => setDrill({ title: 'Open hazards – ' + p.id, sub: hz.length ? 'Measurements and bills are blocked until these are resolved. Click a form for details.' : 'No open hazards on this work.', cols: FCOLS, rows: formRows(hz), page: { jump: 'sfForms', label: 'Go to safety forms' } });
  const kSla = () => setDrill(details('SLA – ' + p.id, [['Work start (agency)', e.start], ['SLA (citizens charter)', e.slaDays + ' days'], ['Days taken', sla.days + ' days'], ['Completion (agency)', e.completedOn], ['Days beyond SLA', sla.over || 0], ['Penalty', sla.over ? '₹' + inr(sla.over * 1000, 0) + ' (₹1,000 per day, sample)' : 'None']], { page: { jump: 'sfSla', label: 'Go to agency dates & SLA' } }));
  const kPen = () => setDrill({ title: 'Penalties – ' + p.id, cols: [{ h: 'Penalty' }, { h: 'Reason / location' }, { h: 'By' }, { h: 'On' }, { h: 'Status' }, { h: 'Amount (₹)', n: true }],
    rows: e.safety.penalties.map((x) => ({ c: [x.type, x.reason, x.by, x.at, x.recovered ? 'Recovered in bill' : 'To recover', inr(x.amt, 0)] })),
    foot: ['Total', '', '', '', '', inr(e.safety.penalties.reduce((s, x) => s + x.amt, 0), 0)], page: { jump: 'sfPen', label: 'Go to penalties' } });
  const kRate = () => setDrill({ title: 'Contractor safety rating – ' + (e.agency || p.id), sub: `Rating ${rating} / 5 = 5 − open hazards (${hz.length}) − penalties ÷ 2 (${Math.floor(e.safety.penalties.length / 2)}) − SLA exceeded (${sla.over ? 1 : 0}). Violations recorded: ${viol}.`,
    cols: [{ h: 'Violation' }, { h: 'When' }, { h: 'Details' }, { h: 'Status' }],
    rows: [...e.safety.forms.filter((x) => x.hazard).map((x) => ({ c: [x.type, x.at, x.hazard, x.resolved ? 'Resolved' : 'Open'], open: { fn: () => formDrill(x) } })), ...e.safety.incidents.map((i) => ({ c: [i.type, i.at, i.desc, i.status] }))] });

  const submitForm = () => {
    if (f.type === 'Completion safety review' && !(f.debris && f.restoration && f.flush)) { toast('Completion review needs debris carting, trench restoration and manhole flushing confirmed'); return; }
    updW((x) => { ensure(x).safety.forms.push({ id: uid(), ...f, at: now(), by: S.role, resolved: !f.hazard }); });
    toast(f.hazard ? 'Form filed – non-compliance routed to SPT, Manager and DGM; measurements blocked until resolved' : 'Safety form filed and routed to SPT & Manager');
    setF({ ...f, hazard: '' });
  };

  return (
    <>
      <WorkBar title="Safety & SPT" sub="Safety forms from the SPT app and the Manager, hazards, incidents, penalties and the SLA for the agency. An open hazard blocks measurements and bills." />
      <div className="kpis">
        <Btn type="button" className="kpi click k6" onClick={kHaz}><span>Open hazards</span><b>{hz.length}</b><small>{hz.length ? 'Measurements blocked' : 'No block on measurements'}</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={kSla}><span>SLA</span><b>{sla.days} / {e.slaDays} days</b><small>{sla.over ? sla.over + ' days over – penalty due' : 'Within SLA (citizens charter)'}</small></Btn>
        <Btn type="button" className="kpi click k3" onClick={kPen}><span>Penalties</span><b>{inr(e.safety.penalties.reduce((s, x) => s + x.amt, 0), 0)}</b><small>{e.safety.penalties.length} imposed · recovered in bills</small></Btn>
        <Btn type="button" className="kpi click k2" onClick={kRate}><span>Contractor safety rating</span><b>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</b><small>{viol} violations recorded</small></Btn>
      </div>
      {inspectionDue(p) && <Block className="note bad" style={{ marginBottom: 12 }}>Routine safety inspection overdue: the last inspection was {inspectionDue(p).d} days ago ({inspectionDue(p).last}); inspections are due every {INSPECT_DAYS} days. Alert sent to SPT and the Manager.</Block>}
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <Section>
          <Block className="card" id="sfForms">
            <H2>Safety forms</H2>
            <div className="scroll"><Tbl>
              <THead><Tr><Th>Form</Th><Th>By · when</Th><Th>Checks</Th><Th>Hazard</Th><Th>Routed to</Th><Th></Th></Tr></THead>
              <TBody>
                {e.safety.forms.length ? e.safety.forms.map((x) => (
                  <Tr key={x.id} className="click" onClick={(ev) => { if (!ev.target.closest('button')) formDrill(x); }}>
                    <Td>{x.type}</Td><Td className="small">{x.by}<br />{x.at}</Td>
                    <Td className="small">{x.type === 'Completion safety review' ? `Debris ${x.debris ? '✔' : '✘'} · Restoration ${x.restoration ? '✔' : '✘'} · Manholes flush ${x.flush ? '✔' : '✘'}` : `PPE ${x.ppe ? '✔' : '✘'} · Barricading ${x.barricade ? '✔' : '✘'} · Emergency contacts ${x.contacts ? '✔' : '✘'}`}</Td>
                    <Td>{x.hazard ? <Tag className={'tag ' + (x.resolved ? 'ok' : 'acc')}>{x.resolved ? 'Resolved' : 'Open'}</Tag> : <Tag className="tag ok">None</Tag>}{x.hazard && <div className="small">{x.hazard}</div>}</Td>
                    <Td className="small">{x.hazard ? 'SPT, Manager, DGM (non-compliant)' : 'SPT, Manager'}</Td>
                    <Td>{x.hazard && !x.resolved && <Btn className="btn sm g" data-act="resolveHazard" onClick={() => { updW((y) => { const z = y.exec.safety.forms.find((q) => q.id === x.id); z.resolved = true; z.resolvedAt = now(); y.exec.safety.incidents.forEach((i) => { i.status = 'Closed'; }); }); toast('Hazard resolved – measurements unblocked'); }}>Mark resolved</Btn>}</Td>
                  </Tr>
                )) : <Tr><Td colSpan={6}>No safety forms filed yet.</Td></Tr>}
              </TBody>
            </Tbl></div>
            <H3 style={{ marginTop: 14 }}>File a safety form</H3>
            <div className="builder">
              <Field label="Form" style={{ gridColumn: 'span 2' }}><Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={FORM_TYPES} /></Field>
              {f.type === 'Completion safety review' ? (
                <>
                  <label className="small"><Inp type="checkbox" checked={f.debris} onChange={(x) => setF({ ...f, debris: x.target.checked })} /> Carting of debris</label>
                  <label className="small"><Inp type="checkbox" checked={f.restoration} onChange={(x) => setF({ ...f, restoration: x.target.checked })} /> Restoration of pipeline trenches</label>
                  <label className="small"><Inp type="checkbox" checked={f.flush} onChange={(x) => setF({ ...f, flush: x.target.checked })} /> Manhole covers flush to road level</label>
                </>
              ) : (
                <>
                  <label className="small"><Inp type="checkbox" checked={f.ppe} onChange={(x) => setF({ ...f, ppe: x.target.checked })} /> PPE used</label>
                  <label className="small"><Inp type="checkbox" checked={f.barricade} onChange={(x) => setF({ ...f, barricade: x.target.checked })} /> Barricading &amp; lighting</label>
                  <label className="small"><Inp type="checkbox" checked={f.contacts} onChange={(x) => setF({ ...f, contacts: x.target.checked })} /> Emergency contacts displayed</label>
                </>
              )}
              <Field label="Hazard found (leave blank if none)" style={{ gridColumn: 'span 3' }}><Inp type="text" value={f.hazard} onChange={(x) => setF({ ...f, hazard: x.target.value })} placeholder="e.g. water logging in excavation" /></Field>
              <Btn className="btn p" data-act="fileSafety" onClick={submitForm}>File form</Btn>
            </div>
          </Block>
          <div className="grid g2" style={{ marginTop: 14 }}>
            <Block className="card" id="sfInc">
              <H2>Incidents</H2>
              {e.safety.incidents.map((i) => <div key={i.id} className="chk"><Tag className={'tag ' + (i.status === 'Open' ? 'acc' : 'ok')}>{i.status}</Tag><span><b>{i.type}</b> · {i.at}<br /><span className="small">{i.desc} · notified {i.notified}</span></span></div>)}
              <div className="grid" style={{ marginTop: 10 }}>
                <Field label="Type"><Select value={inc.type} onChange={(v) => setInc({ ...inc, type: v })} options={['Near miss', 'Accident', 'Unsafe condition', 'Safety violation']} /></Field>
                <Field label="Description"><Inp type="text" value={inc.desc} onChange={(x) => setInc({ ...inc, desc: x.target.value })} /></Field>
                <Btn className="btn a" disabled={!inc.desc.trim()} onClick={() => { updW((x) => { ensure(x).safety.incidents.push({ id: uid(), ...inc, at: now(), notified: 'GM, Safety Officer', status: 'Open' }); }); setInc({ ...inc, desc: '' }); toast('Incident logged – GM and Safety Officer notified'); }}>Report incident</Btn>
              </div>
              {viol >= 2 && <Block className="note">Repeated violations on this work – the system recommends a penalty or corrective action.</Block>}
            </Block>
            <Block className="card" id="sfPen">
              <H2>Penalties</H2>
              {e.safety.penalties.map((x) => <div key={x.id} className="chk"><Tag className={'tag ' + (x.recovered ? 'ok' : 'warn')}>{x.recovered ? 'Recovered' : 'To recover'}</Tag><span>{x.type} · ₹{inr(x.amt, 0)}<br /><span className="small">{x.reason} · {x.by} · {x.at}</span></span></div>)}
              <div className="grid" style={{ marginTop: 10 }}>
                <Field label="Penalty (penalty master)"><Select value={pen.type} onChange={(v) => setPen({ ...pen, type: v })} options={PENALTIES.map(([n, a]) => [n, `${n} – ₹${inr(a, 0)}`])} /></Field>
                <Field label="Reason / location"><Inp type="text" value={pen.reason} onChange={(x) => setPen({ ...pen, reason: x.target.value })} /></Field>
                <Btn className="btn" onClick={() => { const a = PENALTIES.find((x) => x[0] === pen.type)[1]; updW((x) => { ensure(x).safety.penalties.push({ id: uid(), type: pen.type, amt: a, reason: pen.reason || '—', by: S.role, at: now(), recovered: false }); }); toast('Penalty proposed – listed for GM and recovered in the next bill'); }}>Propose penalty</Btn>
              </div>
              <P className="small">Proposed penalties for non-compliant works are listed for the GM (also in the GM's notifications). Penalty amounts shown are sample values for the prototype.</P>
            </Block>
          </div>
          <Block className="card" id="sfSla" style={{ marginTop: 14 }}>
            <H2>Agency dates &amp; SLA</H2>
            <div className="builder">
              <Field label="Work start date (agency)"><Inp type="date" value={e.start || ''} onChange={(x) => { const v = x.target.value; updW((y) => { ensure(y).start = v; }); }} /></Field>
              <Field label="SLA (days, as per citizens charter)"><Inp type="number" value={e.slaDays} onChange={(x) => { const v = +x.target.value; updW((y) => { ensure(y).slaDays = v; }); }} /></Field>
              <Field label="Completion date (agency)"><Inp type="date" value={e.completedOn || ''} onChange={(x) => { const v = x.target.value; updW((y) => { ensure(y).completedOn = v; }); }} /></Field>
              <Btn className="btn" disabled={!sla.over} onClick={() => { updW((y) => { ensure(y).safety.penalties.push({ id: uid(), type: 'SLA exceeded', amt: sla.over * 1000, reason: sla.over + ' days beyond SLA (₹1,000 per day, sample)', by: 'System', at: now(), recovered: false }); }); toast('SLA penalty generated automatically'); }}>Generate SLA penalty</Btn>
            </div>
            {!hasForm(p, 'Completion safety review') && <P className="small">The Manager files the completion safety review (debris, trench restoration, manhole flushing) before the final bill.</P>}
          </Block>
          <Block className="card" style={{ marginTop: 14 }}>
            <H2>Safety gear &amp; equipment at site (IMS)</H2>
            <P className="small" style={{ marginTop: 0 }}>Safety gear and specialised equipment placed at site by SPT, tracked against the Stores (IMS) issue number.</P>
            {/* .scroll: on narrow phones the table scrolls inside the card instead of widening the page */}
            <div className="scroll"><Tbl><THead><Tr><Th>Item</Th><Th className="n">Qty</Th><Th>IMS issue no.</Th><Th>Placed on</Th><Th>Status</Th><Th></Th></Tr></THead>
              <TBody>{(e.safety.gear || []).length ? e.safety.gear.map((g) => (
                <Tr key={g.id}><Td>{g.item}</Td><Td className="n">{g.qty}</Td><Td>{g.ims}</Td><Td className="small">{g.at}</Td><Td>{g.back ? <Tag className="tag ok">Returned {g.back}</Tag> : <Tag className="tag warn">At site</Tag>}</Td>
                  <Td>{!g.back && <Btn className="btn sm" onClick={() => { updW((y) => { const z = y.exec.safety.gear.find((q) => q.id === g.id); z.back = now(); }); toast('Returned to Stores'); }}>Return to Stores</Btn>}</Td></Tr>
              )) : <Tr><Td colSpan={6}>No safety gear recorded for this work.</Td></Tr>}</TBody>
            </Tbl></div>
            <div className="builder" style={{ marginTop: 10 }}>
              <Field label="Item" style={{ gridColumn: 'span 2' }}><Select value={gear.item} onChange={(v) => setGear({ ...gear, item: v })} options={GEAR} /></Field>
              <Field label="Qty"><Inp type="number" min="1" value={gear.qty} onChange={(x) => setGear({ ...gear, qty: x.target.value })} /></Field>
              <Field label="IMS issue no."><Inp type="text" value={gear.ims} onChange={(x) => setGear({ ...gear, ims: x.target.value })} placeholder="e.g. GP/SPT/2026/0412" /></Field>
              <Btn className="btn" disabled={!gear.ims.trim()} onClick={() => { updW((y) => { const s = ensure(y).safety; s.gear = [...(s.gear || []), { id: uid(), ...gear, qty: +gear.qty || 1, at: now(), by: S.role }]; }); toast('Safety gear placed at site recorded'); setGear({ ...gear, ims: '' }); }}>Record gear at site</Btn>
            </div>
          </Block>
        </Section>
        <Section><Block className="card w"><H2>Safety &amp; QC App – mobile preview</H2><PhonePreview p={p} updW={updW} /><P className="small">Preview of the separate <b>Safety &amp; QC mobile app (Android &amp; iOS)</b> required by tender section 2.2.1.1, used by SPT and field staff. This web application is for office users; the mobile app is built separately and syncs its data here. Shown: role-wise logins, live map navigation, QR code reader, dynamic inspection forms, equipment pickup, notification centre and offline mode.</P></Block></Section>
      </div>
    </>
  );
}

