// Estimate step 7 – General Abstract: abstract total + statutory additions (%) + seigniorage + editable
// lump-sum entries (road cutting, TSSPDCL, tree cutting …) + rounding off = estimate value (tender 2.1.1.7).
import React from 'react';
import { Field, Select } from '../../components/common.jsx';
import { noteRoute } from '../../lib/workflow.js';
import { inr, amt, words } from '../../lib/format.js';
import { useStore } from '../../state/store.jsx';
import { details } from '../../components/Drill.jsx';
import { Block, Btn, H2, H3, Inp, Lbl, P, Section, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function GeneralAbstract({ p, g, upd, setStep }) {
  const { setDrill } = useStore();
  const pct = (x) => setDrill(details(x.n, [['Basis', 'Part I – cost of works ₹' + inr(g.part1)], ['Percentage (statutory master)', x.p + '%'], ['Amount = Part I × ' + x.p + '%', '₹' + inr(x.a)], ['Part', x.part === 2 ? 'II – reimbursable' : 'III – LS provision']], { page: { fn: () => { setDrill(null); window.scrollTo(0, document.body.scrollHeight); }, label: 'Change in the statutory additions list' } }));
  const a2 = g.add.filter((x) => x.part === 2), a3 = g.add.filter((x) => x.part === 3);
  const gst = p.stat.find((s) => s.k === 'gst');
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
      <Section>
        <H2>General Abstract</H2>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Sl.</Th><Th>Description</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>
            <Tr className="grp-row"><Td colSpan={3}>Part I – Working items</Td></Tr>
            <Tr className="click" onClick={() => setStep(4)} title="Opens the Abstract estimate"><Td>1</Td><Td>Cost of estimate – Part I</Td><Td className="n">{inr(g.part1)}</Td></Tr>
            <Tr className="grp-row"><Td colSpan={3}>Part II – Reimbursable items</Td></Tr>
            {a2.map((x, i) => <Tr key={x.k} className="click" onClick={() => pct(x)}><Td>{i + 2}</Td><Td>{x.n} @ {x.p}%</Td><Td className="n">{inr(x.a)}</Td></Tr>)}
            <Tr className="click" onClick={() => setStep(5)} title="Opens the Seigniorage step"><Td>{a2.length + 2}</Td><Td>Seigniorage charges</Td><Td className="n">{inr(g.sg.total)}</Td></Tr>
            <Tr className="grp-row"><Td colSpan={3}>Part III – LS provisions</Td></Tr>
            {a3.map((x, i) => <Tr key={x.k} className="click" onClick={() => pct(x)}><Td>{a2.length + 3 + i}</Td><Td>{x.n} @ {x.p}%</Td><Td className="n">{inr(x.a)}</Td></Tr>)}
            {p.ls.map((x, i) => (
              <Tr key={i}>
                <Td>{a2.length + a3.length + 3 + i}</Td>
                <Td><Inp type="text" value={x.n} onChange={(e) => upd((d) => { d.ls[i].n = e.target.value; })} /></Td>
                <Td className="n"><Inp type="number" value={x.a} onChange={(e) => upd((d) => { d.ls[i].a = +e.target.value || 0; })} style={{ width: 130, textAlign: 'right' }} /></Td>
              </Tr>
            ))}
            <Tr><Td></Td><Td><Btn className="btn sm" onClick={() => upd((d) => { d.ls.push({ n: 'Other lump-sum item', a: 0 }); })}>+ Add lump-sum entry</Btn></Td><Td></Td></Tr>
            <Tr><Td></Td><Td>Rounding off (to next {p.round >= 1e5 ? '₹1 lakh' : p.round >= 1e4 ? '₹10,000' : '₹1,000'})</Td><Td className="n">{inr(g.round)}</Td></Tr>
            <Tr className="tot"><Td></Td><Td>Grand total (Part I + II + III)</Td><Td className="n">{inr(g.total)}</Td></Tr>
          </TBody>
        </Tbl></div>
        <P><b>{amt(g.total)}</b> – Rupees {words(g.total)} only.</P>
      </Section>
      <Section className="card">
        <H3>Statutory additions</H3>
        {p.stat.map((s, i) => (
          <Lbl key={s.k} className="chk">
            <Inp type="checkbox" checked={s.on} onChange={(e) => { const v = e.target.checked; upd((d) => { d.stat[i].on = v; }); }} />
            <span style={{ flex: 1 }}>{s.n}<br /><span className="small">Part {s.part === 2 ? 'II' : 'III'} · effective {s.eff}</span></span>
            {s.k === 'gst'
              ? <Select value={s.p} onChange={(v) => upd((d) => { d.stat.find((x) => x.k === 'gst').p = +v; })} options={[[18, '18%'], [12, '12%']]} style={{ width: 90 }} />
              : <b>{s.p}%</b>}
          </Lbl>
        ))}
        {gst.p !== 18 && <Block className="note bad">GST differs from the configured 18% for works contracts. The estimate will carry a justification flag for GM review.</Block>}
        <Field label="Round the estimate up to the next" style={{ marginTop: 10 }}>
          <Select value={p.round} onChange={(v) => upd((d) => { d.round = +v; })} options={[[1000, '₹1,000'], [10000, '₹10,000'], [100000, '₹1 lakh']]} />
        </Field>
        <Block className="note i">Approval route set from this value: proposal note by <b>{noteRoute(g.total)}</b>; LOA by <b>{g.total > 1e6 ? 'Director (ECV above ₹10 lakh)' : 'tender calling authority'}</b>.</Block>
      </Section>
    </div>
  );
}
