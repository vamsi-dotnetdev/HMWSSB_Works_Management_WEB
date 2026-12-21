// Estimate step 1 – Work details: proposal type, name, head and type of work, MCC / non-MCC reference, region down
// to section, SoR year, price date and monthly rates month – the details printed on every estimate page.
import React from 'react';
import { Field, Select } from '../../components/common.jsx';
import { HEADS, PROPOSAL_TYPES } from '../../lib/constants.js';
import { basisWarnings, editionOf, editionOn, WAGE_ZONES, fmtDate } from '../../lib/rates.js';
import { Block, H2, Inp, Section, TextArea } from '../../components/ui/index.jsx';
 
export default function WorkDetails({ p, upd }) {
  const set = (k) => (v) => upd((d) => { d[k] = v; });
  const txt = (k) => ({ value: p[k], onChange: (e) => set(k)(e.target.value) });
  return (
    <div className="grid g2">
      <Section className="card">
        <H2>Work</H2>
        <div className="grid">
          <Field label="Proposal Type" req><Select value={p.proposalType || ''} onChange={set('proposalType')} options={[[ '', 'Choose…'], ...PROPOSAL_TYPES]} /></Field>
          <Field label="Name of work" req><TextArea rows={2} {...txt('name')} /></Field>
          <div className="grid g2">
            <Field label="Head of works" req><Select search showAllOnOpen value={p.head} onChange={set('head')} options={[['', 'Choose…'], ...HEADS]} /></Field>
            <Field label="Type of work" req><Select value={p.type} onChange={set('type')} options={[['', 'Choose…'], 'New', 'Replacement', 'Repair / maintenance', 'Augmentation']} /></Field>
          </div>
          <Field label="MCC / Non-MCC complaint reference" req><Inp type="text" {...txt('mcc')} /></Field>
          <Field label="Reference" req><TextArea rows={3} {...txt('just')} /></Field>
        </div>
      </Section>
      <Section className="card">
        <H2>Jurisdiction &amp; rate basis</H2>
        <div className="grid g2">
          <Field label="Region"><Select value={p.region || (p.id === 'DRAFT' ? '' : 'Region 2 (East)')} onChange={set('region')} options={[['', 'Choose…'], 'Region 1 (Central)', 'Region 2 (East)', 'Region 3 (West)', 'Region 4 (North)']} /></Field>
          <Field label="Zone"><Select value={p.zone || (p.id === 'DRAFT' ? '' : 'Zone – Uppal')} onChange={set('zone')} options={[['', 'Choose…'], 'Zone – Uppal', 'Zone – Habsiguda', 'Zone – Kapra', 'Zone – Malkajgiri']} /></Field>
          <Field label="Circle"><Select value={p.circle || ''} onChange={set('circle')} options={[['', 'Choose…'], 'O&M Circle 1', 'O&M Circle 2', 'O&M Circle 3', 'O&M Circle 4', 'Transmission Circle', 'Projects Circle']} /></Field>
          <Field label="Division"><Select value={p.division || ''} onChange={set('division')} options={[['', 'Choose…'], 'Division 5', 'Division 6', 'Division 7', 'Division 8']} /></Field>
          <Field label="Sub-division"><Select value={p.sub || ''} onChange={set('sub')} options={[['', 'Choose…'], 'Sub-division 1', 'Sub-division 2', 'Sub-division 3']} /></Field>
          <Field label="Section"><Select value={p.section || ''} onChange={set('section')} options={[['', 'Choose…'], 'Section Uppal', 'Section Ramanthapur', 'Section Habsiguda', 'Section Nacharam']} /></Field>
          <Field label="SoR year" req><Select id="wdSor" value={p.sor || ''} onChange={set('sor')} options={[['', 'Choose…'], ['2026-27', '2026-27 (issued 29.06.2026 – zone-wise wages; item rates not loaded)'], ['2025-26', '2025-26 (rates loaded)'], ['2024-25', '2024-25 (archived)'], ['2023-24', '2023-24 (archived)'], ['2022-23', '2022-23 (archived)'], ['2021-22', '2021-22 (archived)']]} /></Field>
          <Field label="Price date (rates as on)" req><Inp type="date" id="wdPd" value={p.pd || ''} onChange={(e) => set('pd')(e.target.value)} /></Field>
          {p.sor === '2026-27' && <Field label="Wage zone (SoR 2026-27)" req><Select value={p.wz || ''} onChange={set('wz')} options={[['', 'Choose…'], ...WAGE_ZONES.map((z) => [z.id, 'Zone ' + z.id + ' – ' + z.label])]} /></Field>}
          <Field label="Monthly rates of" req><Select value={p.month || ''} onChange={set('month')} options={[['', 'Choose…'], 'July 2025', 'June 2025', 'May 2025']} /></Field>
        </div>
        <div className="small" style={{ margin: '8px 0' }}>
          {editionOf(p.sor) && <div>{`SoR ${p.sor} is in force from ${fmtDate(editionOf(p.sor).effectiveFrom)} (proceedings dated ${fmtDate(editionOf(p.sor).proceedings)}).`}</div>}
          {editionOf(p.sor) && editionOf(p.sor).go && <div>{editionOf(p.sor).go}</div>}
          {p.pd && editionOn(p.pd) && <div>{`On the price date, SoR ${editionOn(p.pd).id} is in force.`}</div>}
          <div>Every line keeps the rate it was priced at (rate snapshot with SoR year and price date).</div>
        </div>
        {basisWarnings(p).map((w, i) => <Block key={i} className="note" style={{ marginBottom: 6 }}>⚠ {w.t}</Block>)}
        {p.sor && p.sor !== '2025-26'
          ? <Block className="note">Only the 2025-26 SoR is loaded in this prototype. In the system, an estimate on an archived SoR uses that year's rates and addendums, and is flagged for review.</Block>
          : <Block className="note i">The system keeps the current and previous 4–5 years of SoR, monthly rates and Master Data, so every estimate is priced on one declared rate basis.</Block>}
      </Section>
    </div>
  );
}
 