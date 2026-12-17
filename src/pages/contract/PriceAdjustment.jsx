// Price adjustment: works ≥ ₹50 lakh and ≥ 18 months, no EOAT with fine; variation beyond ±5% of TS-month rates.
// Materials (cement, steel, PH items) are adjusted on the material share of the rate and,
// where G.O.35 applies, labour wage revisions on the labour share of the rate.

import React from 'react';
import { WorkBar, useWork, Chain, applyChain } from '../../components/ExecCommon.jsx';
import { paEligible, paRows, MONTHLY, go35On, LABOUR_IDX } from '../../lib/execution.js';
import { inr, rs } from '../../lib/format.js';
import { printEl } from '../../lib/export.js';
import { useStore } from '../../state/store.jsx';
import { details } from '../../components/Drill.jsx';
import { Block, Btn, H2, Inp, Lbl, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// Revised estimate with adjusted rates (tender 2.3.1.6 output): adjustment spread over the executed quantity of each item
function revisedEstimate(all) {
  const m = new Map();
  all.forEach((r) => { const k = r.id.replace(/-(Material|Labour)$/, ''); const x = m.get(r.label) || { label: r.label, q: 0, rate: r.rate, amt: 0, adj: 0, seen: new Set() }; if (!x.seen.has(k)) { x.seen.add(k); x.q += r.q; x.amt += r.q * r.rate; } x.adj += r.adj; m.set(r.label, x); });
  return [...m.values()].map((x) => ({ ...x, newRate: x.q ? x.rate + x.adj / x.q : x.rate }));
}

export default function PriceAdjustment() {
  const { p, updW, S } = useWork();
  const { setDrill } = useStore();
  const [onlyAdj, setOnlyAdj] = React.useState(true);
  const [rev, setRev] = React.useState(false);
  const revRef = React.useRef(null);
  if (!p) return <WorkBar title="Price Adjustment" />;
  const el = paEligible(p);
  const all = el.ok ? paRows(p) : [];
  const shown = onlyAdj ? all.filter((r) => r.adj) : all;
  const sum = (f) => all.filter(f).reduce((s, r) => s + r.adj, 0);
  const mat = sum((r) => r.comp === 'Material');
  const lab = sum((r) => r.comp === 'Labour');
  const total = mat + lab;
  const pa = (p.exec && p.exec.pa) || { step: 0, hist: [] };
  const go35 = go35On(p);
  const canEdit = pa.step === 0 && !(p.exec && p.exec.closed);
  // drill-down: calculation of one entry, and the entries behind a component / index
  const calc = (r) => setDrill(details(r.label + ' – ' + r.comp, [['Item', r.label], ['Component', r.comp + (r.cat ? ' – ' + r.cat : '')], ['Recorded (rate month)', r.month], ['Quantity', inr(r.q)], ['Agreement rate', '₹' + inr(r.rate)], ['Share of the component in the rate', r.share + '%'],
    ['Component value = qty × rate × share', '₹' + inr(r.base)], ['Index variation from TS month', (r.v > 0 ? '+' : '') + inr(r.v) + '%'], ['Variation beyond ±5%', r.beyond ? inr(r.beyond) + '%' : 'Within ±5% – no adjustment'], ['Adjustment = component value × variation beyond 5%', '₹' + inr(r.adj)]]));
  const list = (title, rs0) => setDrill({ title, sub: 'Click an entry to see the calculation.', cols: [{ h: 'Item' }, { h: 'Component' }, { h: 'Month' }, { h: 'Variation', n: true }, { h: 'Adjustment (₹)', n: true }],
    rows: rs0.map((r) => ({ c: [r.label, r.comp + (r.cat ? ' – ' + r.cat : ''), r.month, inr(r.v) + '%', inr(r.adj)], open: { fn: () => calc(r) } })), foot: ['Total', '', '', '', inr(rs0.reduce((a, r) => a + r.adj, 0))] });
  const setGo35 = (v) => updW((x) => { x.exec.pa = x.exec.pa || { step: 0, hist: [] }; x.exec.pa.go35 = v; });
  return (
    <>
      <WorkBar title="Price Adjustment" sub="Rates of cement, steel and public-health items, and labour wages where G.O.35 applies, are compared with the TS-month rates. Only the variation beyond ±5% is adjusted, using the monthly rate of 28 days before the date of recording." />
      <div className="grid g3" style={{ marginBottom: 14 }}>
        <Block className={'note ' + (el.cv >= 5e6 ? 'ok' : 'bad')}>Contract value {rs(el.cv)} – {el.cv >= 5e6 ? 'meets' : 'below'} ₹50 lakh</Block>
        <Block className={'note ' + (el.months >= 18 ? 'ok' : 'bad')}>Agreement period {el.months} months – {el.months >= 18 ? 'meets' : 'below'} 18 months</Block>
        <Block className={'note ' + (!el.fine ? 'ok' : 'bad')}>{el.fine ? 'EOAT granted with fine – not eligible' : 'No EOAT with fine'}</Block>
      </div>
      {!el.ok ? <Block className="note i">This work is not eligible for price adjustment. Choose the 18-month 300 mm feeder main work to see the calculation.</Block> : (
        <>
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)', alignItems: 'start' }}>
            <Block className="card">
              <H2>Monthly rate index (TS month = 100)</H2>
              <div className="scroll"><Tbl>
                <THead><Tr><Th>Material / labour</Th>{MONTHLY.months.map((m) => <Th key={m} className="n">{m}</Th>)}</Tr></THead>
                <TBody>{Object.entries(MONTHLY.idx).map(([k, v]) => <Tr key={k} className="click" onClick={() => list('Entries using the ' + k + ' index', all.filter((r) => (k === LABOUR_IDX ? r.comp === 'Labour' : r.cat === k)))}><Td>{k}</Td>{v.map((x, i) => <Td key={i} className="n">{x}</Td>)}</Tr>)}</TBody>
              </Tbl></div>
              <P className="small">Sample indices for the prototype; in the system the material indices come from the monthly rates published by BOCE and the labour index from the wage rates notified under G.O.35.</P>
            </Block>
            <Block className="card">
              <H2>Labour wage revision (G.O.35)</H2>
              <Lbl className="chk" style={{ cursor: canEdit ? 'pointer' : 'default' }}>
                <Inp type="checkbox" checked={go35} disabled={!canEdit} onChange={(e) => setGo35(e.target.checked)} />
                <span>G.O.35 is applicable to this agreement</span>
              </Lbl>
              <P className="small" style={{ marginTop: 8 }}>
                {go35
                  ? `Labour share of each measured item is adjusted with the ${LABOUR_IDX} index; only the change beyond ±5% of the TS-month wage is paid or recovered.`
                  : 'Labour wages are not adjusted for this agreement; only materials are considered.'}
                {!canEdit && ' The setting is locked once the price adjustment is sent for approval.'}
              </P>
              <div className="kpis" style={{ gridTemplateColumns: '1fr 1fr', margin: '12px 0 0' }}>
                <Btn type="button" className="kpi click k1" style={{ minHeight: 0 }} onClick={() => list('Material component', all.filter((r) => r.comp === 'Material' && r.adj))}><span>Materials</span><b>{rs(mat)}</b></Btn>
                <Btn type="button" className="kpi click k2" style={{ minHeight: 0 }} onClick={() => list('Labour component (G.O.35)', all.filter((r) => r.comp === 'Labour' && r.adj))}><span>Labour (G.O.35)</span><b>{rs(lab)}</b></Btn>
              </div>
            </Block>
          </div>
        <Block className="card" style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <H2 style={{ margin: 0 }}>Item-wise price adjustment</H2>
            <Lbl className="chk" style={{ border: 0, padding: 0, cursor: 'pointer' }}><Inp type="checkbox" checked={onlyAdj} onChange={(e) => setOnlyAdj(e.target.checked)} /><span>Only entries beyond ±5% ({all.filter((r) => r.adj).length} of {all.length})</span></Lbl>
          </div>
          <div className="scroll"><Tbl>
            <THead><Tr><Th>Item</Th><Th>Component</Th><Th>Recorded (rate month)</Th><Th className="n">Qty</Th><Th className="n">Rate (₹)</Th><Th className="n">Share</Th><Th className="n">Component value (₹)</Th><Th className="n">Variation</Th><Th className="n">Beyond ±5%</Th><Th className="n">Adjustment (₹)</Th></Tr></THead>
            <TBody>
              {shown.map((r) => (
                <Tr key={r.id} className="click" onClick={() => calc(r)}>
                  <Td style={{ minWidth: 240 }}>{r.label}</Td>
                  <Td><Tag className={'tag ' + (r.comp === 'Labour' ? 'warn' : 'ok')}>{r.comp}</Tag>{r.comp === 'Material' && <div className="small">{r.cat}</div>}</Td>
                  <Td>{r.month}</Td><Td className="n">{inr(r.q)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{r.share}%</Td><Td className="n">{inr(r.base)}</Td>
                  <Td className="n">{r.v > 0 ? '+' : ''}{inr(r.v)}%</Td><Td className="n">{r.beyond ? (r.beyond > 0 ? '+' : '') + inr(r.beyond) + '%' : '—'}</Td><Td className="n">{inr(r.adj)}</Td>
                </Tr>
              ))}
              <Tr className="click" onClick={() => list('Material component', all.filter((r) => r.comp === 'Material' && r.adj))}><Td colSpan={9}>Material component (cement, steel, public-health items)</Td><Td className="n">{inr(mat)}</Td></Tr>
              <Tr className="click" onClick={() => list('Labour component (G.O.35)', all.filter((r) => r.comp === 'Labour' && r.adj))}><Td colSpan={9}>Labour component – wage revision under G.O.35{go35 ? '' : ' (not applicable)'}</Td><Td className="n">{inr(lab)}</Td></Tr>
              <Tr className="tot"><Td colSpan={9}>Total price adjustment {total >= 0 ? 'payable to agency' : 'recoverable from agency'}</Td><Td className="n">{inr(total)}</Td></Tr>
            </TBody>
          </Tbl></div>
          <P className="small">Component value = quantity × rate × share of the component in the rate analysis (SoR 2025-26 data workbook). Shown in the working estimate as the labour / material / machinery breakup.</P>
        </Block>
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', marginTop: 14, alignItems: 'start' }}>
            <Block className="card"><H2>Price adjustment report</H2>
              <Btn type="button" className="kpi click k3" style={{ minHeight: 0, marginBottom: 12 }} onClick={() => list('Price adjustment – all entries', all.filter((r) => r.adj))}><span>Price adjustment</span><b>{rs(total)}</b><small>{all.length} component entries considered · {total >= 0 ? 'payable to agency' : 'recoverable from agency'}</small></Btn>
              <P className="small">Item-wise escalation with respect to the monthly rates of 28 days before the date of recording. On approval the amount is added to the next bill.</P>
              <Btn className="btn" onClick={() => setRev(!rev)}>{rev ? 'Hide' : 'View'} revised estimate with adjusted rates</Btn>
            </Block>
            <Block className="card"><H2>Approval</H2>
              <Chain name="pa" state={pa} onAct={(k, rem) => updW((x) => { x.exec.pa = x.exec.pa || { step: 0, hist: [] }; applyChain(x.exec.pa, 'pa', k, rem, S.role); })} doneText="Price adjustment approved; revised estimate with adjusted rates generated." />
            </Block>
          </div>
          {rev && (() => { const rows = revisedEstimate(all); const t0 = rows.reduce((a, r) => a + r.amt, 0); return (
            <Section className="card" style={{ marginTop: 14 }}>
              <Block className="row" style={{ justifyContent: 'space-between' }}><H2 style={{ margin: 0 }}>Revised estimate with adjusted rates</H2><Btn className="btn sm" onClick={() => printEl(revRef.current)}>Print</Btn></Block>
              <div ref={revRef} className="scroll"><Tbl>
                <THead><Tr><Th>Item</Th><Th className="n">Executed qty</Th><Th className="n">Agreement rate (₹)</Th><Th className="n">Adjusted rate (₹)</Th><Th className="n">Amount at agreement rate (₹)</Th><Th className="n">Amount at adjusted rate (₹)</Th></Tr></THead>
                <TBody>{rows.map((r) => <Tr key={r.label} className="click" onClick={() => list(r.label + ' – adjustment entries', all.filter((x) => x.label === r.label))}><Td>{r.label}</Td><Td className="n">{inr(r.q)}</Td><Td className="n">{inr(r.rate)}</Td><Td className="n">{inr(r.newRate)}</Td><Td className="n">{inr(r.amt)}</Td><Td className="n">{inr(r.amt + r.adj)}</Td></Tr>)}
                  <Tr className="tot"><Td colSpan={4}>Total</Td><Td className="n">{inr(t0)}</Td><Td className="n">{inr(t0 + total)}</Td></Tr></TBody>
              </Tbl></div>
              <P className="small">Adjusted rate = agreement rate + (material and labour adjustment of the item ÷ executed quantity). Finance processes the escalation on approval.</P>
            </Section>
          ); })()}
        </>
      )}
    </>
  );
}
