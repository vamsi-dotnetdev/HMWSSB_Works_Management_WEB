import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Field, Select, SizeSelect, SizeBadge } from '../../components/common.jsx';
import { PIPES, DEPTH, dimsOf } from '../../lib/constants.js';
import { ITEMS, buildPipeline, sizeRec, qty, sizeTxt, rateOf, masterRate, snapOf, lineKey } from '../../lib/estimate.js';
import { inr, rs, uid } from '../../lib/format.js';
import { formulaText } from '../../lib/formula.js';
import { allWarnings, refreshRates } from '../../lib/rates.js';
import AddItems from './AddItems.jsx';
import { Block, Btn, H2, H3, Inp, Lbl, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
 
const estimateStyles = `
  .estimate-section-three{container-type:inline-size;min-width:0;overflow-wrap:anywhere}
  .estimate-section-three .estimate-generation{margin:12px 0}
  .estimate-section-three summary{cursor:pointer;font-weight:600;padding:4px 0}
  .estimate-section-three .estimate-dimensions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,66px),1fr));gap:6px}
  .estimate-section-three .estimate-measurements{table-layout:fixed;width:100%}
  .estimate-section-three .estimate-measurements input:not([type=checkbox]){box-sizing:border-box;width:100%;min-width:0}
  .estimate-section-three .estimate-measurements td,.estimate-section-three .estimate-measurements th{white-space:normal;overflow-wrap:anywhere;vertical-align:top}
  .estimate-section-three .estimate-measurements th:nth-child(1){width:6%}
  .estimate-section-three .estimate-measurements th:nth-child(2){width:23%}
  .estimate-section-three .estimate-measurements th:nth-child(3){width:30%}
  .estimate-section-three .estimate-measurements th:nth-child(5){width:6%}
  .estimate-section-three .estimate-measurements th:nth-child(6){width:12%}
  .estimate-section-three .estimate-measurements th:nth-child(8){width:7%}
  .estimate-section-three .estimate-item-heading td{background:var(--soft)}
  @container (max-width:819px){
    .estimate-section-three .estimate-measurements,.estimate-section-three .estimate-measurements tbody{display:block}
    .estimate-section-three .estimate-measurements thead{display:block}
    .estimate-section-three .estimate-measurements thead tr{display:block}
    .estimate-section-three .estimate-measurements thead th:first-child{display:block;width:auto}
    .estimate-section-three .estimate-measurements thead th:not(:first-child){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);padding:0}
    .estimate-section-three .estimate-measurements tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:8px 0;border:1px solid var(--line);border-radius:8px}
    .estimate-section-three .estimate-measurements tbody td{display:block;text-align:start}
    .estimate-section-three .estimate-measurements td[data-label]::before{display:block;content:attr(data-label);font-size:.78rem;color:var(--mute)}
    .estimate-section-three .estimate-measurements tbody .estimate-item-heading{grid-template-columns:minmax(2.5rem,auto) minmax(0,1fr)}
    .estimate-section-three .estimate-measurements td:nth-child(2),.estimate-section-three .estimate-measurements td:nth-child(3),.estimate-section-three .estimate-measurements td[colspan]{grid-column:1/-1}
    .estimate-section-three .estimate-measurements tbody .estimate-item-heading td[colspan]{grid-column:auto}
  }
`;

const DIM_LABEL = { N: 'Quantity', L: 'L (m)', B: 'B (m)', D: 'D (m)' };
 
function PipelineBuilder({ upd, est }) {
  const { S, toast } = useStore();
  // lines of the estimate being edited (a new draft, or a returned proposal opened for correction)
  const draftLines = () => { const d = S.estOpen ? S.proposals.find((x) => x.id === S.estOpen) : S.draft; return d ? d.lines : []; };
  const [b, setB] = useState({ mat: 'di_k7', dia: '150', len: 500, bt: 10, cc: 10, wbm: 0, rock: 8, depth: '' });
  const mat = ITEMS[b.mat];
  const kind = PIPES.find((x) => x.id === b.mat).kind;
  const rec = sizeRec(mat, { size: b.dia });
  const set = (k) => (e) => setB({ ...b, [k]: e.target.value });
  const changeMat = (v) => { const it = ITEMS[v]; setB({ ...b, mat: v, dia: it.s.some((s) => s.s === b.dia) ? b.dia : it.s[Math.min(1, it.s.length - 1)].s }); };
  // live preview of what "Generate items" will add: one item per job of laying the pipeline
  const preview = +b.len > 0 ? buildPipeline(b) : [];
  const pvTotal = preview.reduce((a, l) => a + qty(l) * (sizeRec(ITEMS[l.item], l) || { r: 0 }).r, 0);
  const generate = () => {
    if (!(+b.len > 0)) { toast('Enter a length'); return; }
    const lines = buildPipeline(b).map((l) => ({ ...l, est }));
    // The same pipe, diameter and length were already generated in this detailed estimate:
    // replace that set instead of adding a duplicate copy (clicking twice used to double the quantities).
    const group = lines.length ? lines[0].grp : '';
    const already = (draftLines() || []).some((l) => l.est === est && l.grp === group);
    if (already && !window.confirm('These items (' + group + ') are already in ' + est + '.\n\nOK = replace them with the new set\nCancel = keep the existing items')) { toast('Nothing added – the items already exist'); return; }
    upd((d) => {
      if (already) d.lines = d.lines.filter((l) => !(l.est === est && l.grp === group));
      lines.forEach((l) => { l.snap = snapOf(l, d); }); d.lines.push(...lines);
    });
    toast(lines.length + ' items ' + (already ? 'replaced' : 'added') + ' – ' + b.dia + ' mm, ' + inr(b.len, 0) + ' m');
  };
  return (
    <div className="estimate-generation">
      <details className="card">
      <summary>Pipeline item settings</summary>
      <P className="small" style={{ marginTop: 8 }}>Pick the pipe and its <b>diameter in mm</b>. The system creates the full set of items with the standard trench rules, and you can edit every measurement afterwards.</P>
      <div className="builder">
        <Field label="Pipe material" style={{ gridColumn: 'span 2' }}><Select id="bMat" value={b.mat} onChange={changeMat} options={PIPES.map((x) => [x.id, x.label])} /></Field>
        <Field label={mat.sl} req><SizeSelect id="bDia" item={b.mat} value={b.dia} onChange={(v) => setB({ ...b, dia: v })} /></Field>
        <Field label="Length (m)" req><Inp type="number" id="bLen" min="1" value={b.len} onChange={set('len')} /></Field>
        <Field label="BT road %"><Inp type="number" id="bBt" min="0" max="100" value={b.bt} onChange={set('bt')} /></Field>
        <Field label="CC road %"><Inp type="number" id="bCc" min="0" max="100" value={b.cc} onChange={set('cc')} /></Field>
        <Field label="WBM road %"><Inp type="number" id="bWbm" min="0" max="100" value={b.wbm} onChange={set('wbm')} /></Field>
        <Field label="Hard rock %"><Inp type="number" id="bRock" min="0" max="100" value={b.rock} onChange={set('rock')} /></Field>
        <Field label="Trench depth (m)"><Inp type="number" id="bDep" step="0.05" placeholder={(kind === 'di' ? DEPTH[b.dia] || 1.2 : 0.9) + ' (auto)'} value={b.depth} onChange={set('depth')} /></Field>
      </div>
      <P className="small" style={{ margin: '8px 0 0' }}>{mat.n} · <b>{rs(rec ? rec.r : 0, 2)}</b> per {mat.u} for {b.dia} mm · source: {mat.src}</P>
      {preview.length > 0 && (
        <Block className="card" style={{ marginTop: 10, background: 'var(--soft)', padding: '10px 14px' }}>
          <b>{'Generate items will add these ' + preview.length + ' items to ' + est + ' (about ' + rs(pvTotal, 0) + '):'}</b>
          <ol className="small" style={{ margin: '6px 0 4px', paddingLeft: 22, columns: '2 320px', columnGap: 28 }}>
            {preview.map((l, i) => {
              const it = ITEMS[l.item];
              return <li key={i} style={{ breakInside: 'avoid', marginBottom: 2 }}>{(it.n.length > 58 ? it.n.slice(0, 58) + '…' : it.n) + (l.size !== '—' ? ' (' + l.size + ' mm)' : '')} – <b>{inr(qty(l))} {it.u}</b>{l.rule ? <span style={{ color: 'var(--mute)' }}>{' · ' + l.rule}</span> : null}</li>;
            })}
          </ol>
          <P className="small" style={{ margin: 0, color: 'var(--mute)' }}>One item for each job of laying the pipeline. A longer or shorter length changes only the quantities, not the number of items. A road or hard-rock box at 0 leaves out that item{kind === 'di' ? '; DI pipes also get joints, gaskets, specials, cutting, sluice valves and valve chambers' : ''}. Generating the same set again offers to replace it.</P>
        </Block>
      )}
      </details>
      <Btn className="btn p" style={{ marginTop: 8 }} data-act="build" onClick={generate}>Generate Items</Btn>
    </div>
  );
}
 
function LineRow({ l, n, upd, sel, setSel, warn, ro }) {
  const it = ITEMS[l.item];
  const ds = dimsOf(it);
  const q = qty(l);
  const setDim = (k, v) => upd((d) => { const x = d.lines.find((y) => y.uid === l.uid); if (x) x[k] = v; });
  const { setDrill } = useStore();
  const r = rateOf(l); const mr = masterRate(l);
  return (
    <Tr style={q <= 0 || l.ferr ? { background: 'var(--accbg)' } : undefined}>
      <Td className="n" data-label="Line">{!ro && <Inp type="checkbox" aria-label={'Select line ' + n} checked={!!sel[l.uid]} onChange={(e) => setSel({ ...sel, [l.uid]: e.target.checked })} style={{ marginRight: 4 }} />}{n}</Td>
      <Td data-label="Item">
        <SizeBadge it={it} l={l} />
        {it.pending && <> <Tag className="tag acc">Rate awaiting approval</Tag></>}
        <Inp type="text" className="ldesc" disabled={ro} aria-label={'Description of line ' + n} placeholder="Add a description (stretch, location…)" value={l.desc || ''} onChange={(e) => upd((d) => { const x = d.lines.find((y) => y.uid === l.uid); if (x) x.desc = e.target.value; })} />
      </Td>
      <Td data-label="Measurements">
        {l.f ? <><Tag className="tag">Formula</Tag> <span className="small">{formulaText(l)}</span>{l.ferr && <div className="small" style={{ color: 'var(--acc)' }}>⚠ {l.ferr}</div>}</> : l.q != null ? <span className="small">{l.rule || 'Derived quantity'}</span> : (
          <>
            <div className="estimate-dimensions">
              {['N', ...['L', 'B', 'D'].filter((key) => ds.includes(key))].map((key) => (
                <Lbl className="f" key={key}>{DIM_LABEL[key]}
                  <Inp type="number" min="0" step="any" inputMode="decimal"
                    aria-label={DIM_LABEL[key] + ' for line ' + n} data-ln={l.uid} data-k={key}
                    value={l[key] ?? ''} disabled={ro} onChange={(event) => setDim(key, event.target.value)} />
                </Lbl>
              ))}
            </div>
            {l.rule && <span className="small">{l.rule}</span>}
          </>
        )}
      </Td>
      <Td className="n" data-label="Measured quantity">{inr(q)}</Td>
      <Td data-label="Unit">{it.u}</Td>
      <Td className="n" data-label="Rate per unit" title={l.snap ? 'Rate taken ' + l.snap.at + ' · SoR ' + l.snap.ed + (l.snap.pd ? ' · price date ' + l.snap.pd : '') : 'Master rate'}>
        <Btn className="btn sm" aria-label={'Rate per unit for line ' + n} onClick={() => setDrill({
          title: 'Rate per Unit', sub: it.n, cols: [{ h: 'Source' }, { h: 'Rate (₹)', n: true }], rows: [
            { c: ['Estimate · ' + it.u, inr(r)] }, { c: [it.src || 'Master Data', inr(mr)] },
            ...(l.snap ? [{ c: ['SoR ' + l.snap.ed + ' · ' + (l.snap.pd || 'No price date'), inr(r)] }] : []),
          ],
        })}>{inr(r)} / {it.u}</Btn>{warn && Math.abs(r - mr) > 0.004 && <div className="small" style={{ color: '#b45309' }}>{'⚠ master ' + inr(mr)}</div>}
      </Td>
      <Td className="n" data-label="Amount">{inr(r * q)}</Td>
      <Td className="nowrap" data-label="Actions">
        {!ro && <Btn className="x" title="Duplicate line" aria-label="Duplicate line" onClick={() => upd((d) => { const i = d.lines.findIndex((y) => y.uid === l.uid); d.lines.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(l)), uid: uid() }); })}>⧉</Btn>}
        {!ro && <Btn className="x" aria-label="Remove line" onClick={() => upd((d) => { d.lines = d.lines.filter((y) => y.uid !== l.uid); })}>×</Btn>}
      </Td>
    </Tr>
  );
}
 
// Rate warnings of the estimate (price date, SoR edition, rate snapshots, pending custom rates)
// export function RateWarnings({ p, upd, ro }) {
//   const w = allWarnings(p);
//   if (!w.length) return <Block className="note ok" style={{ marginBottom: 12 }}>{`Rates: every line is priced on SoR ${p.sor} as on ${p.pd || '—'} and matches the master rates. No rate warnings.`}</Block>;
//   const fixable = w.some((x) => x.fix === 'refresh');
//   return (
//     <Section className="card" id="rateWarn" style={{ marginBottom: 14 }}>
//       <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
//         <H2 style={{ margin: 0 }}>{`Rate warnings (${w.length})`}</H2>
//         {fixable && !ro && <Btn className="btn sm" onClick={() => upd((d) => refreshRates(d))}>Refresh all rates to the master</Btn>}
//       </Block>
//       {w.map((x, i) => (
//         <div key={i} className="chk">
//           <Tag className={'tag ' + (x.lvl === 'block' ? 'acc' : x.lvl === 'warn' ? 'warn' : '')}>{x.lvl === 'block' ? 'Blocks submission' : x.lvl === 'warn' ? 'Check' : 'Note'}</Tag>
//           <span style={{ flex: 1 }}>{x.name && <b>{x.name}: </b>}{x.t}</span>
//           {x.fix === 'refresh' && !ro && <Btn className="btn sm" onClick={() => upd((d) => refreshRates(d, x.k))}>Use master rate</Btn>}
//         </div>
//       ))}
//     </Section>
//   );
// }
 
// A proposal can hold more than one detailed estimate (tender 2.1.1.7 "Detailed Estimate/s"),
// e.g. one for the pipeline and one for valve chambers; the abstract combines all of them.
const lineAmt = (l) => rateOf(l) * qty(l);
 
function EstimateTabs({ p, upd, cur, setCur, ro }) {
  const ests = p.ests || ['Detailed estimate 1'];
  const [name, setName] = useState('');
  const of = (e, i) => p.lines.filter((l) => (l.est || ests[0]) === e || (!ests.includes(l.est) && i === 0));
  const { toast } = useStore();
  // default name: the next free number, e.g. "Detailed estimate 2", "Detailed estimate 3", ...
  // (counts from the highest number in use, so it still works after an estimate is deleted)
  const nextName = () => {
    const top = ests.reduce((m, e) => { const x = /^Detailed estimate (\d+)$/.exec(e); return x ? Math.max(m, +x[1]) : m; }, 0);
    let n = Math.max(top, ests.length) + 1;
    while (ests.includes('Detailed estimate ' + n)) n++;
    return 'Detailed estimate ' + n;
  };
  const add = () => {
    const n = name.trim() || nextName();
    if (ests.some((e) => e.toLowerCase() === n.toLowerCase())) { toast('"' + n + '" already exists – enter another name'); return; }
    upd((d) => { d.ests = [...(d.ests || ['Detailed estimate 1']), n]; });
    setCur(ests.length); setName('');
  };
  // Delete the selected detailed estimate together with all its lines.
  // If it is the only one left, its lines are removed and an empty "Detailed estimate 1" remains.
  const del = () => {
    const i = cur, e = ests[i], gone = of(e, i);
    const amt = rs(gone.reduce((a, l) => a + lineAmt(l), 0), 0);
    const msg = ests.length > 1
      ? `Delete "${e}" and its ${gone.length} line(s) (${amt})?\n\nThis cannot be undone.`
      : `"${e}" is the only detailed estimate. Remove all its ${gone.length} line(s) (${amt}) and start it empty?\n\nThis cannot be undone.`;
    if (!window.confirm(msg)) return;
    const ids = gone.map((l) => l.uid);
    upd((d) => {
      d.lines = d.lines.filter((l) => !ids.includes(l.uid));
      const list = d.ests || ['Detailed estimate 1'];
      d.ests = list.length > 1 ? list.filter((x) => x !== e) : ['Detailed estimate 1'];
    });
    setCur(0);
  };
  const curName = ests[cur];
  const curCount = curName ? of(curName, cur).length : 0;
  return (
    <Section className="card" style={{ marginBottom: 14 }}>
      <H3>3.1 Detailed estimates in this proposal</H3>
      <Block className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        {ests.map((e, i) => (
          <Btn key={e} className={'btn' + (i === cur ? ' p' : '')} onClick={() => setCur(i)}>
            {e} · {of(e, i).length} lines · {rs(of(e, i).reduce((a, l) => a + lineAmt(l), 0), 0)}
          </Btn>
        ))}
        <Lbl className="f" style={{ flex: '1 1 230px', maxWidth: '100%' }}>New detailed estimate (optional name)<Inp type="text" disabled={ro} value={name} onChange={(e) => setName(e.target.value)} placeholder={nextName() + ' (or type a name)'} /></Lbl>
        <Btn className="btn" disabled={ro} onClick={add}>+ Add detailed estimate</Btn>
        <Btn className="btn" style={{ color: 'var(--acc)', borderColor: 'var(--accbg)' }} disabled={ro || (ests.length === 1 && !curCount)} onClick={del}
          title={ests.length > 1 ? 'Delete the selected detailed estimate and all its lines' : 'Remove all lines of this detailed estimate'}>
          🗑 {ests.length > 1 ? 'Delete "' + curName + '"' : 'Clear "' + curName + '"'}
        </Btn>
      </Block>
      <P className="small" style={{ margin: '8px 0 0' }}>New items are added to the selected detailed estimate. The abstract estimate combines all of them. Items made with "Generate items" on the GIS step go into the first detailed estimate.</P>
    </Section>
  );
}
 
export default function DetailedEstimate({ p, upd, ro }) {
  const ests = p.ests || ['Detailed estimate 1'];
  const [cur, setCur] = useState(0);
  const [find, setFind] = useState('');
  const [sel, setSel] = useState({});
  const [move, setMove] = useState('');
  const est = ests[Math.min(cur, ests.length - 1)];
  const mine = (l) => (l.est || ests[0]) === est || (!ests.includes(l.est) && est === ests[0]);
  const all = p.lines.filter(mine);
  const f = find.trim().toLowerCase();
  const lines = f ? all.filter((l) => { const it = ITEMS[l.item]; return (it.n + ' ' + (it.code || '') + ' ' + (l.desc || '') + ' ' + l.grp + ' ' + sizeTxt(it, l)).toLowerCase().includes(f); }) : all;
  // Number the full estimate first so filtering never renumbers its measurement rows.
  const visibleIds = new Set(lines.map((line) => line.uid));
  const groups = new Map();
  for (const line of all) {
    if (!groups.has(line.grp)) groups.set(line.grp, new Map());
    const items = groups.get(line.grp);
    if (!items.has(line.item)) items.set(line.item, []);
    items.get(line.item).push(line);
  }
  let itemNumber = 0;
  const sections = [...groups].map(([group, items]) => ({
    group,
    items: [...items].map(([item, rows]) => {
      const number = ++itemNumber;
      return { item, number, rows: rows.map((line, index) => ({ line, number: number + '.' + (index + 1) }))
        .filter(({ line }) => visibleIds.has(line.uid)) };
    }).filter(({ rows }) => rows.length),
  })).filter(({ items }) => items.length);
  const chosen = Object.keys(sel).filter((k) => sel[k] && all.some((l) => l.uid === k));
  const warnKeys = new Set(allWarnings(p).filter((w) => w.k).map((w) => w.k));
  const total = all.reduce((a, l) => a + lineAmt(l), 0);
  return (
    <section className="estimate-section-three" aria-labelledby="estimate-section-three-title">
      <style>{estimateStyles}</style>
      <H2 id="estimate-section-three-title">3. Estimate</H2>
      <EstimateTabs p={p} upd={upd} cur={Math.min(cur, ests.length - 1)} setCur={setCur} ro={ro} />
      {/* <RateWarnings p={p} upd={upd} ro={ro} /> */}
      <Section style={{ marginTop: 14 }} id="measSheet">
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
          <H3 style={{ margin: 0 }}>3.2 {est} – Measurements</H3>
          <Block className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
            <Lbl className="f" style={{ flex: '1 1 190px', maxWidth: '100%' }}>Find in measurements<Inp type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="item, code, description…" /></Lbl>
            {!ro && <Btn className="btn sm" onClick={() => { if (window.confirm('Remove all ' + all.length + ' lines of ' + est + '?')) upd((d) => { d.lines = d.lines.filter((l) => !mine(l)); }); }}>Clear all lines</Btn>}
          </Block>
        </Block>
        {/* {!ro && <PipelineBuilder upd={upd} est={est} />} */}
        {!ro && chosen.length > 0 && (
          <Block className="row bulkbar" style={{ gap: 8, alignItems: 'center', margin: '8px 0' }}>
            <b>{chosen.length + ' selected'}</b>
            <Btn className="btn sm" onClick={() => { upd((d) => { d.lines = d.lines.filter((l) => !chosen.includes(l.uid)); }); setSel({}); }}>Delete selected</Btn>
            <Btn className="btn sm" onClick={() => { upd((d) => { const add = d.lines.filter((l) => chosen.includes(l.uid)).map((l) => ({ ...JSON.parse(JSON.stringify(l)), uid: uid() })); d.lines.push(...add); }); setSel({}); }}>Duplicate selected</Btn>
            {ests.length > 1 && <><Select aria-label="Move to detailed estimate" value={move} onChange={setMove} options={[['', 'Move to…'], ...ests.filter((e) => e !== est)]} style={{ width: 'min(200px, 100%)' }} />
              <Btn className="btn sm" disabled={!move} onClick={() => { upd((d) => { d.lines.forEach((l) => { if (chosen.includes(l.uid)) l.est = move; }); }); setSel({}); setMove(''); }}>Move</Btn></>}
            <Btn className="btn sm" onClick={() => setSel({})}>Clear selection</Btn>
          </Block>
        )}
        <div className="estimate-table-wrap"><Tbl className="estimate-measurements">
          <THead><Tr><Th>{!ro && <Inp type="checkbox" aria-label="Select all lines" checked={lines.length > 0 && lines.every((l) => sel[l.uid])} onChange={(e) => setSel(e.target.checked ? Object.fromEntries(lines.map((l) => [l.uid, true])) : {})} />} #</Th><Th>Item</Th><Th>Measurements</Th><Th className="n">Measured quantity</Th><Th>Unit</Th><Th className="n">Rate per Unit (₹)</Th><Th className="n">Amount (₹)</Th><Th></Th></Tr></THead>
          <TBody>
            {sections.length ? sections.map(({ group, items }) => (
              <React.Fragment key={group}>
                <Tr className="grp-row"><Td colSpan={8}>{group}</Td></Tr>
                {items.map(({ item, number, rows }) => (
                  <React.Fragment key={item}>
                    <Tr className="estimate-item-heading">
                      <Td className="n"><b>{number}</b></Td>
                      <Td colSpan={7}><b>{ITEMS[item].n}</b>{ITEMS[item].cat && ITEMS[item].code && <span className="small"> · {ITEMS[item].code}</span>}</Td>
                    </Tr>
                    {rows.map(({ line, number: rowNumber }) => (
                      <LineRow key={line.uid} l={line} n={rowNumber} upd={upd} sel={sel} setSel={setSel}
                        warn={warnKeys.has(lineKey(line))} ro={ro} />
                    ))}
                  </React.Fragment>
                ))}
              </React.Fragment>
            )) : <Tr><Td colSpan={8}>{f ? 'No line matches "' + find + '".' : 'No items yet. Add items from the SoR below.'}</Td></Tr>}
            {all.length > 0 && <Tr className="tot"><Td colSpan={6}>{est + ' – total' + (f ? ' (all lines)' : '')}</Td><Td className="n">{inr(total)}</Td><Td /></Tr>}
          </TBody>
        </Tbl></div>
      </Section>
      {!ro && <AddItems p={p} upd={upd} est={est} heading="3.3 Add items from SoR & Master Data" />}
    </section>
  );
}
 