// Estimate step 5 – Abstract estimate: total quantity of each item (from all detailed estimates) × its rate
// from Master Data / OD / quotation = amount (tender 2.1.1.7). Read-only: change quantities in step 3.
import React from 'react';
import { useStore } from '../../state/store.jsx';
import { SizeBadge, Exportable } from '../../components/common.jsx';
import { inr } from '../../lib/format.js';
import { linesDrill } from '../../components/Drill.jsx';
import { masterRate, lineKey } from '../../lib/estimate.js';
// import { RateWarnings } from './DetailedEstimate.jsx';
import { Block, Btn, H2, P, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function AbstractStep({ g, p, upd, ro }) {
  const { setModal, setDrill } = useStore();
  const show = (r) => setDrill(linesDrill(p, r.it.n + (r.size && r.size !== '—' ? ' – ' + r.size : ''), p.lines.filter((l) => l.item === r.item && l.size === r.size && (l.ang || '') === (r.ang || '')), `Total ${inr(r.q)} ${r.it.u} × ₹${inr(r.rate)} (${r.it.src}) = ₹${inr(r.amt)}. Lines of the detailed estimate:`));
  return (
    <>
      <H2>Abstract estimate</H2>
      <P className="small" style={{ marginTop: -6 }}>Quantities are summed from the detailed estimate; rates are fetched from Master Data for the selected size and cannot be edited here.</P>
      <Exportable name="abstract-estimate"><div className="scroll"><Tbl>
        <THead><Tr><Th>Sl.</Th><Th>Description of work</Th><Th className="n">Quantity</Th><Th>Unit</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th><Th>Rate source · as on</Th></Tr></THead>
        <TBody>
          {g.rows.map((r, i) => (
            <Tr key={i} className="click" onClick={(	) => show(r)}><Td className="n">{i + 1}</Td><Td>{r.it.n} <SizeBadge it={r.it} l={r} /></Td><Td className="n">{inr(r.q)}</Td><Td>{r.it.u}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.amt)}</Td><Td className="small">{r.it.src}{(() => { const l = p.lines.find((x) => lineKey(x) === lineKey(r)); return l && l.snap ? <> · {l.snap.ed}{l.snap.pd ? ', ' + l.snap.pd : ''}{Math.abs(masterRate(l) - r.rate) > 0.004 ? <span style={{ color: '#b45309' }}> ⚠ master ₹{inr(masterRate(l))}</span> : null}</> : null; })()}</Td></Tr>
          ))}
          <Tr className="tot"><Td></Td><Td>Total – Part I (cost of works)</Td><Td></Td><Td></Td><Td></Td><Td className="n">{inr(g.part1)}</Td><Td></Td></Tr>
        </TBody>
      </Tbl></div></Exportable>
      <Block className="row" style={{ marginTop: 10 }}><Btn className="btn" data-act="doc" data-d="abstract" onClick={() => setModal({ kind: 'abstract', pid: p.id })}>Print view (Annexure E)</Btn></Block>
    </>
  );
}
