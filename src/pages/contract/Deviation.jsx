// Deviation statement: agreement vs work done + to be done, excess / less, >10% flagged with justification

import React from 'react';
import { Exportable } from '../../components/common.jsx';
import { useStore } from '../../state/store.jsx';
import { itemDrill, devRowsDrill } from '../../components/Drill.jsx';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { deviationRows } from '../../lib/execution.js';
import { inr, rs } from '../../lib/format.js';
import { Block, Btn, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function Deviation() {
  const { p, updW, S } = useWork();
  const { setDrill } = useStore();
  if (!p) return <WorkBar title="Deviation Statement" />;
  if (!p.exec || !p.exec.emb || p.exec.emb.step < 3) return <><WorkBar title="Deviation Statement" sub="" /><Block className="note i">The deviation statement uses e-MBook data. Issue the e-MBook for this work first.</Block></>;
  const rows = deviationRows(p);
  const dev = p.exec.dev;
  const devRows = rows.filter((r) => Math.abs(r.diff) > 0.005);
  const excess = r => r.diff > 0;
  const plus = devRows.filter(excess).reduce((s, r) => s + r.amt, 0);
  const minus = devRows.filter((r) => !excess(r)).reduce((s, r) => s + r.amt, 0);
  const missing = devRows.filter((r) => r.flag && !(dev.just[r.key] || '').trim());
  const edit = dev.step === 0;
  const dd = (t, list, sub) => setDrill(devRowsDrill(p, t + ' – ' + p.id, list, setDrill, sub));
  return (
    <>
      <WorkBar title="Deviation Statement" sub="Compares agreement quantities with work done plus work to be done. Items beyond 10% are flagged and need a justification before the statement can be approved." />
      <div className="kpis">
        <Btn type="button" className="kpi click k6" onClick={() => dd('Excess work', devRows.filter(excess))}><span>Excess work</span><b>{rs(plus)}</b><small>{devRows.filter(excess).length} items</small></Btn>
        <Btn type="button" className="kpi click k2" onClick={() => dd('Less work', devRows.filter((r) => !excess(r)))}><span>Less work</span><b>{rs(Math.abs(minus))}</b><small>{devRows.filter((r) => !excess(r)).length} items</small></Btn>
        <Btn type="button" className="kpi click k1" onClick={() => dd('Net cost impact', devRows)}><span>Net cost impact</span><b>{rs(plus + minus)}</b><small>{inr(((plus + minus) / (rows.reduce((s, r) => s + r.agreed * r.rate, 0) || 1)) * 100)}% of agreement</small></Btn>
        <Btn type="button" className="kpi click k4" onClick={() => dd('Items beyond 10%', devRows.filter((r) => r.flag), missing.length ? missing.length + ' item(s) still need a justification. Click an item to see its e-MBook entries.' : undefined)}><span>Flagged beyond 10%</span><b>{devRows.filter((r) => r.flag).length}</b><small>{missing.length ? missing.length + ' need justification' : 'All justified'}</small></Btn>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)' }}>
        <Section className="card">
          <H2>Item-wise deviation</H2>
          <Exportable name="deviation-statement"><div className="scroll"><Tbl>
            <THead><Tr><Th>Item</Th><Th className="n">Agreement</Th><Th className="n">Done + to do</Th><Th className="n">Excess / less</Th><Th className="n">%</Th><Th className="n">Cost impact (₹)</Th><Th>Justification</Th></Tr></THead>
            <TBody>
              {devRows.length ? devRows.map((r) => (
                <Tr key={r.key} className="click" onClick={(ev) => { if (!ev.target.closest('input,button')) setDrill(itemDrill(p, r)); }} style={r.flag ? { background: 'var(--warnbg)' } : undefined}>
                  <Td>{r.label}{r.supp && <> <Tag className="tag warn">Supplemental</Tag></>}</Td>
                  <Td className="n">{inr(r.agreed)}</Td><Td className="n">{inr(r.total)}</Td>
                  <Td className="n">{r.diff > 0 ? '+' : ''}{inr(r.diff)} {r.u}</Td>
                  <Td className="n">{r.flag ? <Tag className="tag acc">{r.pct > 0 ? '+' : ''}{r.pct}%</Tag> : r.pct + '%'}</Td>
                  <Td className="n">{inr(r.amt)}</Td>
                  <Td>{edit ? <Inp type="text" style={{ minWidth: 200 }} value={dev.just[r.key] || ''} placeholder={r.flag ? 'Required – site condition, design change…' : 'Optional'} onChange={(e) => { const v = e.target.value; updW((x) => { x.exec.dev.just[r.key] = v; }); }} /> : <span className="small">{dev.just[r.key] || '—'}</span>}</Td>
                </Tr>
              )) : <Tr><Td colSpan={7}>No deviations – work done plus work to be done matches the agreement.</Td></Tr>}
            </TBody>
          </Tbl></div></Exportable>
          <P className="small">Work to be done is taken from the working estimate; the system keeps the balance agreement quantity where no forecast is entered.</P>
        </Section>
        <Section className="card"><H2>Approval</H2>
          <Chain name="dev" state={dev} blocks={missing.length ? missing.map((r) => 'Justification missing: ' + r.label) : []} onAct={(k, rem) => updW((x) => applyChain(x.exec.dev, 'dev', k, rem, S.role))} doneText="Deviation statement approved and incorporated in the working estimate." />
        </Section>
      </div>
    </>
  );
}
