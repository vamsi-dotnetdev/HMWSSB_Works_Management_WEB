// Extension of Agreement Time (EOAT): with / without fine, fine auto-calculated, revised schedule

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork, Chain, applyChain, progressOf } from '../../components/ExecCommon.jsx';
import { Field, Select } from '../../components/common.jsx';
import { eoatFine, addDays, CHAINS } from '../../lib/execution.js';
import { newExec } from '../../lib/seedExec.js';
import { inr, rs, now } from '../../lib/format.js';
import { ExecMap, execLengths } from '../execution/EMBookExtra.jsx';
import { printEl } from '../../lib/export.js';
import { details, measDrill } from '../../components/Drill.jsx';
import { Block, Btn, H2, H3, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// location-based delay categories validated on GIS (tender 2.3.1.5 – Integration)
const LOC = ['None', 'Site access issue', 'Road-cutting permission pending', 'Utility shifting (electricity / telecom)', 'Traffic restriction / police permission'];

// GIS validation of location-based delays (tender 2.3.1.5 / 2.3.2 b)
function GisDelay({ p, cur }) {
  const { setDrill } = useStore();
  const l = execLengths(p);
  const pipes = (p.exec ? p.exec.meas : []).filter((m) => /pipe|_k7|_k9|hdpe/.test(m.item) && m.L);
  const len = (t, list) => setDrill(measDrill(p, t + ' – ' + p.id, list, 'Pipeline entries in the e-MBook behind this length. Click an entry to open the e-MBook.'));
  return (
    <Section className="card" style={{ marginTop: 14 }}>
      <H2>GIS – location-based delay validation</H2>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <ExecMap p={p} plan={l.plan} done={l.done} pend={l.pend} height={260} />
        <div>
          <Tbl><TBody>
            <Tr><Td>Planned length (Schedule A)</Td><Td className="n">{inr(l.plan, 0)} m</Td></Tr>
            <Tr className="click" onClick={() => len('Laid & checked', pipes.filter((m) => m.chk.dgm))}><Td>Laid &amp; checked</Td><Td className="n">{inr(l.done, 0)} m</Td></Tr>
            <Tr className="click" onClick={() => len('Recorded, awaiting check', pipes.filter((m) => !m.chk.dgm))}><Td>Recorded, awaiting check</Td><Td className="n">{inr(l.pend, 0)} m</Td></Tr>
            <Tr><Td>Still to be laid</Td><Td className="n">{inr(Math.max(0, l.plan - l.done - l.pend), 0)} m</Td></Tr>
          </TBody></Tbl>
          {cur && cur.loc && cur.loc !== 'None'
            ? <Block className="note">{cur.no}: {cur.loc}{cur.stretch ? ' at ' + cur.stretch : ''} – the stretch shown grey on the map is not yet laid, which supports the delay.</Block>
            : <P className="small">When a request reports a location-based delay (site access, road-cutting permission, utility shifting), the reviewing officer checks it against the stretches still to be laid on the map.</P>}
        </div>
      </div>
    </Section>
  );
}

export default function Eoat() {
  const { p, updW, S } = useWork();
  const { toast, setDrill, update } = useStore();
  const [f, setF] = useState({ days: 30, reason: '', attrib: 'Department', dailyRate: 5000, loc: 'None', stretch: '' });
  const [rep, setRep] = useState(false);
  const repRef = React.useRef(null);
  const [sel, setSel] = useState(null);
  if (!p) return <WorkBar title="Extension of Time (EOAT)" />;
  const e = p.exec || newExec(p);
  const agDate = (p.agr && p.agr.dt) || (e.start || new Date().toISOString().slice(0, 10));
  const months = (p.agr && p.agr.months) || 6;
  const orig = addDays(agDate, Math.round(months * 30.4));
  const approved = e.eoat.filter((x) => x.step >= (x.n > 1 ? CHAINS.eoatN : CHAINS.eoat1).length);
  const revised = addDays(orig, approved.reduce((s, x) => s + (+x.days || 0), 0));
  const cur = e.eoat.find((x) => x.no === sel) || e.eoat[e.eoat.length - 1];
  const fine = eoatFine(f);
  // drill-down behind the KPI cards
  const chainOf = (x) => (x.n > 1 ? CHAINS.eoatN : CHAINS.eoat1);
  const eoatList = (title, list) => setDrill({ title: title + ' – ' + p.id, sub: 'Click a request to open it.', cols: [{ h: 'No.' }, { h: 'Days', n: true }, { h: 'Reason' }, { h: 'Category' }, { h: 'Fine (₹)', n: true }, { h: 'Status' }],
    rows: list.map((x) => ({ c: [x.no, x.days, x.reason, x.attrib === 'Contractor' ? 'With fine' : 'Without fine', inr(eoatFine(x).fine, 0), x.step >= chainOf(x).length ? 'Approved' : 'With ' + chainOf(x)[x.step][0]], open: { fn: () => { setDrill(null); setSel(x.no); } } })),
    foot: ['Total', list.reduce((a, x) => a + (+x.days || 0), 0), '', '', inr(list.reduce((a, x) => a + eoatFine(x).fine, 0), 0), ''] });
  return (
    <>
      <WorkBar title="Extension of Time (EOAT)" sub="Time extension for incomplete works. Delay by the department is extended without fine; delay by the contractor attracts the fine defined in the agreement." />
      <div className="kpis">
        <Btn type="button" className="kpi click k1" onClick={() => setDrill(details('Original completion – ' + p.id, [['Agreement', p.agr ? p.agr.no : ''], ['Agreement date', agDate], ['Period of completion', months + ' months'], ['Original completion', orig], ['Agency', e.agency]]))}><span>Original completion</span><b>{orig}</b><small>{months} months from {agDate}</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={() => eoatList('Extensions approved', approved)}><span>Revised completion</span><b>{revised}</b><small>{approved.length} extension(s) approved</small></Btn>
        <Btn type="button" className="kpi click k2" title="Opens the e-MBook in Module II" onClick={() => { update((s) => { s.module = 'm2'; }); toast('Switched to Module II'); window.location.hash = 'embook'; }}><span>Physical progress</span><b>{progressOf(p)}%</b><small>From e-MBook</small></Btn>
        <Btn type="button" className="kpi click k6" onClick={() => eoatList('Fine levied (contractor-attributable)', approved.filter((x) => x.attrib === 'Contractor'))}><span>Fine levied</span><b>{rs(approved.reduce((s, x) => s + eoatFine(x).fine, 0))}</b><small>Contractor-attributable days</small></Btn>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }}>
        <Section>
          <Block className="card">
            <H2>EOAT requests</H2>
            {e.eoat.length ? (
              <div className="scroll"><Tbl>
                <THead><Tr><Th>No.</Th><Th>Days</Th><Th>Reason</Th><Th>Category</Th><Th className="n">Fine (₹)</Th><Th>Status</Th></Tr></THead>
                <TBody>{e.eoat.map((x) => { const ch = x.n > 1 ? CHAINS.eoatN : CHAINS.eoat1; return (
                  <Tr key={x.no} className="click" onClick={() => setSel(x.no)} style={cur && cur.no === x.no ? { background: 'var(--field)' } : undefined}>
                    <Td><b>{x.no}</b></Td><Td className="n">{x.days}</Td><Td>{x.reason}</Td><Td><Tag className={'tag ' + (x.attrib === 'Contractor' ? 'acc' : 'ok')}>{x.attrib === 'Contractor' ? 'With fine' : 'Without fine'}</Tag></Td>
                    <Td className="n">{inr(eoatFine(x).fine)}</Td><Td>{x.step >= ch.length ? <Tag className="tag ok">Approved</Tag> : <Tag className="tag warn">With {ch[x.step][0].replace(/\//g, ' / ')}</Tag>}</Td>
                  </Tr>); })}</TBody>
              </Tbl></div>
            ) : <P className="small">No extensions requested.</P>}
          </Block>
          <Block className="card" style={{ marginTop: 14 }}>
            <H2>New EOAT request</H2>
            <div className="builder">
              <Field label="Extension (days)" req><Inp type="number" value={f.days} onChange={(x) => setF({ ...f, days: x.target.value })} /></Field>
              <Field label="Delay attributable to" req><Select value={f.attrib} onChange={(v) => setF({ ...f, attrib: v })} options={[['Department', 'Department (approvals, unforeseen)'], ['Contractor', 'Contractor']]} /></Field>
              <Field label="Fine per day (₹, as per agreement)"><Inp type="number" value={f.dailyRate} onChange={(x) => setF({ ...f, dailyRate: x.target.value })} /></Field>
              <Field label="Reason with delay analysis" req style={{ gridColumn: 'span 3' }}><Inp type="text" value={f.reason} onChange={(x) => setF({ ...f, reason: x.target.value })} placeholder="e.g. road-cutting permission delayed" /></Field>
              <Field label="Location-based delay (GIS)" style={{ gridColumn: 'span 2' }}><Select value={f.loc} onChange={(v) => setF({ ...f, loc: v })} options={LOC} /></Field>
              {f.loc !== 'None' && <Field label="Affected stretch / chainage"><Inp type="text" value={f.stretch} onChange={(x) => setF({ ...f, stretch: x.target.value })} placeholder="e.g. Ch. 640 – 780 m" /></Field>}
              <Field label="Supporting documents"><Inp type="file" multiple /></Field>
              <Btn className="btn p" data-act="newEoat" disabled={!f.reason.trim() || !(+f.days > 0)} onClick={() => { const n = e.eoat.length + 1; updW((x) => { x.exec = x.exec || newExec(x); x.exec.eoat.push({ no: 'EOAT-' + n, n, ...f, days: +f.days, dailyRate: +f.dailyRate, step: 1, hist: [{ s: 0, by: S.role, act: 'Submitted', at: now(), rem: f.reason }] }); }); setSel('EOAT-' + n); setF({ ...f, reason: '' }); toast('EOAT-' + n + ' submitted to DGM'); }}>Submit EOAT</Btn>
            </div>
            <P className="small">Fine for this request: <b>{rs(fine.fine)}</b> ({fine.days} contractor days × ₹{inr(f.dailyRate, 0)}). {e.eoat.length ? 'This is a further extension: approval by CGM / Director / ENC, and MD / Government for high-value works.' : 'First extension: approved by GM / CGM.'}</P>
          </Block>
        </Section>
        <Section className="card">
          <H2>{cur ? cur.no + ' – approval' : 'Approval'}</H2>
          {cur ? <Chain name={cur.n > 1 ? 'eoatN' : 'eoat1'} state={cur} onAct={(k, rem) => updW((x) => applyChain(x.exec.eoat.find((y) => y.no === cur.no), cur.n > 1 ? 'eoatN' : 'eoat1', k, rem, S.role))} doneText={`${cur.no} approved: completion revised by ${cur.days} days; fine ${rs(eoatFine(cur).fine)}.`} /> : <P className="small">Select or submit a request.</P>}
          <H3 style={{ marginTop: 14 }}>Revised work schedule</H3>
          <Tbl><THead><Tr><Th>Milestone</Th><Th>Original</Th><Th>Revised</Th></Tr></THead>
            <TBody>{[['25% physical progress', 0.25], ['50% physical progress', 0.5], ['75% physical progress', 0.75], ['Completion', 1]].map(([n, f]) => { const d0 = addDays(agDate, Math.round(months * 30.4 * f)); const shift = approved.reduce((s, x) => s + (+x.days || 0), 0); return <Tr key={n}><Td>{n}</Td><Td>{d0}</Td><Td>{shift && f > progressOf(p) / 100 ? <b>{addDays(d0, shift)}</b> : d0}</Td></Tr>; })}</TBody></Tbl>
          <Block className="note i" style={{ marginTop: 12 }}>Checklist: delay analysis with documents, penalty calculation, revised schedule. GIS shows location-based delays such as site access issues.</Block>
          {cur && <Btn className="btn" style={{ marginTop: 10 }} onClick={() => setRep(!rep)}>{rep ? 'Hide' : 'View'} EOAT approval report</Btn>}
        </Section>
      </div>
      {p.exec && <GisDelay p={p} cur={cur} />}
      {rep && cur && (
        <Section className="card" style={{ marginTop: 14 }}>
          <Block className="row" style={{ justifyContent: 'space-between' }}><H2 style={{ margin: 0 }}>EOAT approval report – {cur.no}</H2><Btn className="btn sm" onClick={() => { if (!printEl(repRef.current)) toast('Allow pop-ups to print'); }}>Print</Btn></Block>
          <div ref={repRef}>
            <Tbl><TBody>
              <Tr><Td>Work</Td><Td>{p.id} · {p.name}</Td></Tr>
              <Tr><Td>Agreement</Td><Td>{p.agr ? p.agr.no : '—'} · {e.agency} · {months} months from {agDate}</Td></Tr>
              <Tr><Td>Extension requested</Td><Td>{cur.days} days · {cur.attrib === 'Contractor' ? 'With fine (contractor-attributable)' : 'Without fine (department-attributable)'}</Td></Tr>
              <Tr><Td>Justification / delay analysis</Td><Td>{cur.reason}. Physical progress {progressOf(p)}% (e-MBook); original completion {orig}.</Td></Tr>
              <Tr><Td>Location-based delay (GIS)</Td><Td>{cur.loc && cur.loc !== 'None' ? cur.loc + (cur.stretch ? ' · ' + cur.stretch : '') + ' – validated on the GIS layout of executed stretches' : 'None reported'}</Td></Tr>
              <Tr><Td>Penalty breakdown</Td><Td>{eoatFine(cur).days} contractor days × ₹{inr(cur.dailyRate || 0, 0)} per day = <b>{rs(eoatFine(cur).fine)}</b></Td></Tr>
              <Tr><Td>Revised completion</Td><Td>{addDays(orig, (+cur.days || 0) + approved.filter((x) => x.no !== cur.no).reduce((s, x) => s + (+x.days || 0), 0))}</Td></Tr>
            </TBody></Tbl>
            <H3>Approval trail</H3>
            <Tbl><THead><Tr><Th>Level</Th><Th>Action</Th><Th>When</Th><Th>Remarks</Th></Tr></THead>
              <TBody>{(cur.hist || []).map((h, i) => <Tr key={i}><Td>{h.by}</Td><Td>{h.act}{h.act !== 'Submitted' && <> · <span className="dsc">✔ DSC</span></>}</Td><Td className="small">{h.at}</Td><Td className="small">{h.rem}</Td></Tr>)}</TBody></Tbl>
            <P className="small">Format as per Annexure G (to be matched with the HMWSSB template).</P>
          </div>
        </Section>
      )}
    </>
  );
}
