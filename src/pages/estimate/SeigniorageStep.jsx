// Estimate step 6 – Seigniorage: mineral quantity (gravel, sand, metal, bricks, slabs) used by each item ×
// the mineral's seigniorage rate (tender 2.1.1.7). Factors come from the standard data.
import React from 'react';
import { SEIG, ITEMS } from '../../lib/estimate.js';
import { useStore } from '../../state/store.jsx';
import { linesDrill } from '../../components/Drill.jsx';
import { qty } from '../../lib/estimate.js';
const MIN_KEY = ['metal', 'sand', 'gravel', 'brick', 'granite', 'slab'];
import { inr } from '../../lib/format.js';
import { Block, H2, H3, P, Section, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export default function SeigniorageStep({ g, p }) {
  const { setDrill } = useStore();
  const s = g.sg;
  const show = (r, i) => { const k = MIN_KEY[i];
    const lines = k ? p.lines.filter((l) => ITEMS[l.item] && ITEMS[l.item].min && ITEMS[l.item].min[k]) : p.lines.filter((l) => l.item === 'mh_pre');
    setDrill(linesDrill(p, 'Seigniorage – ' + r.n, lines, `Mineral quantity ${inr(r.q)} ${r.u || 'Cum'} × ₹${inr(r.r)} = ₹${inr(r.a)}. Items that use this mineral:`, { h: 'Mineral qty', f: (l) => inr(k ? qty(l) * ITEMS[l.item].min[k] : qty(l)) })); };
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
      <Section>
        <H2>Seigniorage charges</H2>
        <P className="small" style={{ marginTop: -6 }}>Mineral quantities are worked out from every item that consumes metal, sand, gravel, bricks or flooring materials, using the per-unit mineral factors of each Master Data item. Groups not used by any item in this estimate show nil.</P>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Mineral</Th><Th className="n">Quantity</Th><Th>Unit</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>
            {s.rows.map((r, i) => <Tr key={r.n} className="click" onClick={() => show(r, i)}><Td>{r.n}</Td><Td className="n">{inr(r.q)}</Td><Td>{r.u || 'Cum'}</Td><Td className="n">{inr(r.r)}</Td><Td className="n">{inr(r.a)}</Td></Tr>)}
            <Tr><Td colSpan={4}>Sub-total</Td><Td className="n">{inr(s.sub)}</Td></Tr>
            <Tr><Td colSpan={4}>SMET @ 30%</Td><Td className="n">{inr(s.smet)}</Td></Tr>
            <Tr><Td colSpan={4}>DMET @ 2%</Td><Td className="n">{inr(s.dmet)}</Td></Tr>
            <Tr><Td colSpan={4}>Add 10% (LS) for rate variation at the time of payment</Td><Td className="n">{inr(s.ls)}</Td></Tr>
            <Tr className="tot"><Td colSpan={4}>Seigniorage charges (to General Abstract)</Td><Td className="n">{inr(s.total)}</Td></Tr>
          </TBody>
        </Tbl></div>
      </Section>
      <Section className="card">
        <H3>Rates applied – G.O.Ms.No.14</H3>
        <Tbl><TBody>
          <Tr><Td>Metal / building stone / M-sand</Td><Td className="n">₹{SEIG.metal} /cum</Td></Tr>
          <Tr><Td>Sand (others)</Td><Td className="n">₹{SEIG.sand} /cum</Td></Tr>
          <Tr><Td>Morram / gravel</Td><Td className="n">₹{SEIG.gravel} /cum</Td></Tr>
          <Tr><Td>Bricks (brick earth)</Td><Td className="n">₹{SEIG.brick} /cum</Td></Tr>
          <Tr><Td>Flooring – granite slabs</Td><Td className="n">₹{inr(SEIG.granite, 0)} /cum</Td></Tr>
          <Tr><Td>Flooring – Shahabad / limestone slabs</Td><Td className="n">₹{SEIG.slab} /sqm</Td></Tr>
        </TBody></Tbl>
        <Block className="note">The client's model estimate (SC sheet) still applies ₹75, ₹40 and ₹25 per cum. The system takes the rates from the seigniorage master, so a superseded rate cannot be used by mistake.</Block>
        <H3>Mineral factors per unit</H3>
        <Tbl><TBody>
          <Tr><Td>PCC / concrete, per cum</Td><Td className="n">metal 0.8 · sand 0.4</Td></Tr>
          <Tr><Td>Gravel filling, per cum</Td><Td className="n">gravel 1.0</Td></Tr>
          <Tr><Td>Quarry dust / stone sand, per cum</Td><Td className="n">metal 1.0</Td></Tr>
          <Tr><Td>RCC precast chamber</Td><Td className="n">₹150 each</Td></Tr>
          <Tr><Td>Brick masonry, per cum (when used)</Td><Td className="n">brick earth 0.5</Td></Tr>
          <Tr><Td>Granite / Shahabad flooring, per sqm (when used)</Td><Td className="n">granite 0.02 · slab 1.0</Td></Tr>
        </TBody></Tbl>
        <P className="small">Factors are maintained by the Administrator.</P>
      </Section>
    </div>
  );
}
