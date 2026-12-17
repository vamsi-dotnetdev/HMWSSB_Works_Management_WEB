import React from 'react';
import { Field } from '../../components/common.jsx';
import { H2, P, Section, TextArea } from '../../components/ui/index.jsx';
import LeadChart from './LeadChart.jsx';

export default function WorkReport({ p, upd, ro }) {
  return <>
    <Section className="card">
      <H2>Work Report</H2>
      <P className="small">Describe the site conditions, scope and proposed work.</P>
      <Field label="Work report"><TextArea rows={7} value={p.workReport || ''} readOnly={ro}
        onChange={(event) => { const report = event.target.value; upd((draft) => { draft.workReport = report; }); }} /></Field>
    </Section>
    <details className="card" style={{ marginTop: 14 }}>
      <summary>{p.leadSigned ? 'Lead chart · signed' : 'Lead chart · signature required before submission'}</summary>
      <fieldset className="plain" disabled={ro}><LeadChart p={p} upd={upd} ro={ro} /></fieldset>
    </details>
  </>;
}
