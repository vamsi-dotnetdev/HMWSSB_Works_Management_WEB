// Quality control: in-house and third-party tests with reports; ties to safety hazards

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork } from '../../components/ExecCommon.jsx';
import { Field, Select } from '../../components/common.jsx';
import { details } from '../../components/Drill.jsx';
import { scheduleA, lineLabel, qcState, openHazards } from '../../lib/execution.js';
import { newExec } from '../../lib/seedExec.js';
import { now, uid } from '../../lib/format.js';
import { Btn, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const TESTS = ['Hydraulic pressure test', 'Concrete cube strength (7 / 28 days)', 'Compaction test of backfill', 'Pipe & fittings material inspection', 'Road restoration (BT / CC) check', 'Workmanship inspection'];

export default function Quality() {
  const { p, updW, S } = useWork();
  const { toast, setDrill } = useStore();
  const [t, setT] = useState({ kind: 'In-house', test: TESTS[0], key: '', result: 'Pass', value: '', report: false });
  if (!p) return <WorkBar title="Quality Control" />;
  const e = p.exec || newExec(p);
  const q = qcState(p);
  const sa = scheduleA(p);
  // drill-down behind the KPI cards and test rows
  const res = (x) => (x.retestOk ? 'Re-test passed' : x.result);
  const testDrill = (x) => setDrill(details(x.test, [['Work', p.id + ' – ' + p.name], ['QC type', x.kind], ['Test', x.test], ['Done by', x.by], ['Date', x.at], ['Observed value', x.value], ['Result', res(x)], ['Test report', x.report ? 'Uploaded' : 'Not uploaded'], ['Effect on billing', x.result === 'Fail' && !x.retestOk ? 'Related bill items held until re-test' : 'None']], { page: { jump: 'qcTests', label: 'Go to tests and inspections' } }));
  const listDrill = (title, list) => setDrill({ title: title + ' – ' + p.id, sub: 'Click a test for details.', cols: [{ h: 'Type' }, { h: 'Test' }, { h: 'By' }, { h: 'When' }, { h: 'Result' }],
    rows: list.map((x) => ({ c: [x.kind, x.test, x.by, x.at || '—', res(x)], open: { fn: () => testDrill(x) } })), page: { jump: 'qcTests', label: 'Go to tests and inspections' } });
  const add = () => {
    updW((x) => { x.exec = x.exec || newExec(x); x.exec.qc.push({ id: uid(), kind: t.kind, test: t.test + (t.key ? ' – ' + lineLabel(sa.find((r) => r.key === t.key)) : ''), item: t.key ? t.key.split('|')[0] : '', at: now(), by: t.kind === 'Third-party' ? 'Third-party QC agency' : S.role, result: t.result, value: t.value, report: t.report }); });
    toast(t.result === 'Fail' ? 'Test failed – related bill items are held until re-test' : 'QC test recorded');
  };
  return (
    <>
      <WorkBar title="Quality Control" sub="In-house tests by department engineers and inspections by the third-party QC agency, with test reports. Only items with approved QC and no safety violations go into the final bill." />
      <div className="kpis">
        <Btn type="button" className="kpi click k1" onClick={() => listDrill('In-house tests', q.inh)}><span>In-house tests</span><b>{q.inh.length}</b><small>{q.inhDone ? 'All complete' : 'Pending results'}</small></Btn>
        <Btn type="button" className="kpi click k3" onClick={() => listDrill('Third-party inspections', q.tp)}><span>Third-party inspections</span><b>{q.tp.length}</b><small>{q.tpDone ? 'All complete' : 'Pending'}</small></Btn>
        <Btn type="button" className="kpi click k6" onClick={() => listDrill('Failed tests (not re-tested)', q.failed)}><span>Failed (not re-tested)</span><b>{q.failed.length}</b><small>{q.failed.length ? 'Billing held' : 'None'}</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={() => setDrill({ title: 'Open safety hazards – ' + p.id, sub: openHazards(p).length ? 'QC re-check is needed after these are cleared.' : 'No hazard reported on this work.', cols: [{ h: 'Form' }, { h: 'Hazard' }, { h: 'Filed' }], rows: openHazards(p).map((x) => ({ c: [x.type, x.hazard, x.at] })), page: { v: 'safety', execSel: p.id, label: 'Open Safety & SPT' } })}><span>Safety tie</span><b>{openHazards(p).length ? 'Hazard open' : 'Clear'}</b><small>{openHazards(p).length ? 'Re-check needed after clearance' : 'No hazard reported'}</small></Btn>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <Section className="card" id="qcTests">
          <H2>Tests and inspections</H2>
          <div className="scroll"><Tbl>
            <THead><Tr><Th>Type</Th><Th>Test</Th><Th>By · when</Th><Th>Result</Th><Th>Report</Th><Th></Th></Tr></THead>
            <TBody>{e.qc.length ? e.qc.map((x) => (
              <Tr key={x.id} className="click" onClick={(ev) => { if (!ev.target.closest('button')) testDrill(x); }}>
                <Td><Tag className="tag">{x.kind}</Tag></Td><Td>{x.test}<div className="small">{x.value}</div></Td><Td className="small">{x.by}<br />{x.at || '—'}</Td>
                <Td><Tag className={'tag ' + (x.result === 'Pass' || x.retestOk ? 'ok' : x.result === 'Fail' ? 'acc' : 'warn')}>{x.retestOk ? 'Re-test passed' : x.result}</Tag></Td>
                <Td>{x.report ? <Tag className="tag ok">Uploaded</Tag> : <span className="small">—</span>}</Td>
                <Td>{x.result === 'Pending' && <Btn className="btn sm g" onClick={() => { updW((y) => { const z = y.exec.qc.find((w) => w.id === x.id); z.result = 'Pass'; z.at = now(); z.report = true; z.value = z.value || 'Satisfactory'; }); toast('Inspection result recorded'); }}>Record pass</Btn>}
                  {x.result === 'Fail' && !x.retestOk && <Btn className="btn sm" onClick={() => updW((y) => { y.exec.qc.find((w) => w.id === x.id).retestOk = true; })}>Re-test passed</Btn>}</Td>
              </Tr>)) : <Tr><Td colSpan={6}>No tests recorded yet.</Td></Tr>}</TBody>
          </Tbl></div>
        </Section>
        <Section className="card">
          <H2>Record a test</H2>
          <div className="grid">
            <Field label="QC type"><Select value={t.kind} onChange={(v) => setT({ ...t, kind: v })} options={['In-house', 'Third-party']} /></Field>
            <Field label="Test"><Select value={t.test} onChange={(v) => setT({ ...t, test: v })} options={TESTS} /></Field>
            <Field label="Schedule A item"><Select value={t.key} onChange={(v) => setT({ ...t, key: v })} options={[['', 'Whole work'], ...sa.filter((r) => !/^(barric|refill|carting)$/.test(r.item)).map((r) => [r.key, lineLabel(r)])]} /></Field>
            <div className="grid g2">
              <Field label="Result"><Select value={t.result} onChange={(v) => setT({ ...t, result: v })} options={['Pass', 'Fail', 'Pending']} /></Field>
              <Field label="Observed value"><Inp type="text" value={t.value} onChange={(x) => setT({ ...t, value: x.target.value })} placeholder="e.g. 22.5 N/mm²" /></Field>
            </div>
            <Field label="Test report"><Inp type="file" onChange={(x) => setT({ ...t, report: x.target.files.length > 0 })} /></Field>
            <Btn className="btn p" data-act="addQc" onClick={add}>Save test</Btn>
          </div>
          <P className="small">Third-party QC agency users log in with their own role and see only the works assigned to them.</P>
        </Section>
      </div>
    </>
  );
}
