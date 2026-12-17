// Rate Masters → SoR & Master Data: Schedule of Rates 2025-26 search, monthly rates, SoR versions,
// conveyance, seigniorage, labour, machinery hire, centering, allowances, statutory additions and master tables.
import React, { useState } from 'react';
import { Select } from '../../components/common.jsx';
import { useStore } from '../../state/store.jsx';
import { searchItems } from '../../lib/catalogue.js';
import { MasterTables } from './RateMastersTables.jsx';
import { qty } from '../../lib/estimate.js';
import { statusOf } from '../../lib/workflow.js';
import { STAT0 } from '../../lib/constants.js';
import { D, itemList, groupsList, sizeOptionLabel } from '../../lib/estimate.js';
import { inr } from '../../lib/format.js';
import { SlabTable } from '../estimate/LeadChart.jsx';
import { MonthlyTab, VersionsTab } from './RateMastersExtra.jsx';
import { HireTab, CenteringTab } from './RateMastersHire.jsx';
import { Block, Btn, H1, H2, H3, Inp, Lbl, P, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const TABS = [['sor', 'SoR & Master Data'], ['monthly', 'Monthly rates'], ['versions', 'SoR versions & import'], ['lead', 'Conveyance'], ['seig', 'Seigniorage'], ['lab', 'Labour rates'], ['hire', 'Machinery hire charges'], ['cent', 'Centering charges'], ['allow', 'Allowances'], ['stat', 'Statutory additions'], ['tables', 'Master data tables']];

function SorTab() {
  const { S, setDrill } = useStore();
  // drill-down: where a rate is used (proposals whose estimate contains this item and size)
  const where = (it, sz) => { const ps = S.proposals.filter((p) => !p.sample && p.lines.some((l) => l.item === it.id && (sz.s === '—' || l.size === sz.s) && (!sz.a || l.ang === sz.a)));
    setDrill({ title: it.n + (sz.s === '—' ? '' : ' – ' + sizeOptionLabel(sz.s)) + (sz.a ? ' ' + sz.a : ''), sub: `Rate ₹${inr(sz.r)} per ${it.u} (${it.src}). Proposals whose estimate uses this rate – click to open:`,
      cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Stage' }, { h: 'Quantity', n: true }, { h: 'Amount (₹)', n: true }],
      rows: ps.map((p) => { const q = p.lines.filter((l) => l.item === it.id && (sz.s === '—' || l.size === sz.s) && (!sz.a || l.ang === sz.a)).reduce((a, l) => a + qty(l), 0); return { c: [p.id, p.name, statusOf(p), inr(q), inr(q * sz.r)], open: { v: 'workflow', sel: p.id } }; }) }); };
  const [grp, setGrp] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState('');
  // ranked keyword search across the full catalogue (all words must match); list capped for speed
  const all = q.trim() ? searchItems(q, { group: grp, limit: 300 }).map((x) => x.it) : itemList().filter((i) => !grp || i.g === grp);
  const list = all.slice(0, 300);
  const cur = list.find((i) => i.id === sel) || list[0];
  return (
    <>
      <Block className="row" style={{ marginBottom: 12 }}>
        <Lbl className="f" style={{ width: 170 }}>SoR year<Select value="2025-26 (current)" onChange={() => {}} options={['2025-26 (current)', '2024-25 (archived)', '2023-24 (archived)', '2022-23 (archived)', '2021-22 (archived)']} /></Lbl>
        <Lbl className="f" style={{ width: 230 }}>Group<Select value={grp} onChange={setGrp} options={[['', 'All groups'], ...groupsList()]} /></Lbl>
        <Lbl className="f" style={{ flex: 1, minWidth: 200 }}>Search<Inp type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. sluice valve, HDPE, bend, PHE-27, mason" /></Lbl>
      </Block>
      <P className="small" style={{ marginTop: -4 }}>{all.length > 300 ? 'Showing 300 of ' + all.length.toLocaleString('en-IN') + ' items – type more words or choose a group to narrow down.' : all.length.toLocaleString('en-IN') + ' item(s).'} Search ranks the best matches first (code, item name, variants).</P>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
        <div className="scroll" style={{ maxHeight: 560, overflow: 'auto' }}><Tbl>
          <THead><Tr><Th>Item</Th><Th>Unit</Th><Th className="n">Sizes</Th></Tr></THead>
          <TBody>{list.map((i) => (
            <Tr key={i.id} className="click" onClick={() => setSel(i.id)} style={cur === i ? { background: 'var(--field)' } : undefined}>
              <Td>{i.n.length > 140 ? i.n.slice(0, 140) + '…' : i.n}<br /><span className="small">{i.code ? i.code + ' · ' : ''}{i.g}{i.rv ? ' · to be confirmed' : ''}</span></Td><Td>{i.u}</Td><Td className="n">{i.s[0].s === '—' ? '—' : i.s.length}</Td>
            </Tr>
          ))}</TBody>
        </Tbl></div>
        <Block className="card">
          {cur ? (
            <>
              <H2>{cur.n}</H2>
              <P className="small">{cur.code ? cur.code + ' · ' : ''}{cur.g} · per {cur.u} · {cur.src}</P>
              {cur.note && <Block className="note">{cur.note}</Block>}
              {cur.rv && <Block className="note">Master data note: {cur.rv}</Block>}
              <div className="scroll" style={{ maxHeight: 420, overflow: 'auto' }}><Tbl>
                <THead><Tr><Th>{cur.s[0].s === '—' ? 'Item' : cur.sl}</Th>{cur.s.some((s) => s.a) && <Th>Angle</Th>}{cur.s.some((s) => s.w) && <Th className="n">Weight (kg)</Th>}<Th className="n">Rate (₹)</Th></Tr></THead>
                <TBody>{cur.s.map((s, i) => (
                  <Tr key={i} className="click" title="Click to see where this rate is used" onClick={() => where(cur, s)}>
                    <Td>{s.s === '—' ? 'Single rate' : cur.cat ? s.s : <span className="size">{sizeOptionLabel(s.s)}</span>}</Td>
                    {cur.s.some((x) => x.a) && <Td>{s.a}</Td>}
                    {cur.s.some((x) => x.w) && <Td className="n">{s.w ?? ''}</Td>}
                    <Td className="n">{inr(s.r)}</Td>
                  </Tr>
                ))}</TBody>
              </Tbl></div>
              <P className="small">Published SoR is read-only. Changes come only through an addendum with an effective date; the history of each rate is kept.</P>
            </>
          ) : 'No item'}
        </Block>
      </div>
    </>
  );
}

export default function RateMasters() {
  const [tab, setTab] = useState('sor');
  const cats = []; D.labour.forEach((l) => { if (!cats.includes(l.c)) cats.push(l.c); });
  return (
    <>
      <H1>Rate Masters</H1>
      <P className="sub">SoR {D.meta.sor} · monthly rates of {D.meta.month} · loaded from <i>{D.meta.file}</i>. {itemList().length} items, {itemList().reduce((s, i) => s + i.s.length, 0)} size-wise rates.</P>
      <div className="tabs">{TABS.map(([k, t]) => <Btn key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</Btn>)}</div>
      {tab === 'sor' && <SorTab />}
      {tab === 'tables' && <MasterTables />}
      {tab === 'monthly' && <MonthlyTab />}
      {tab === 'versions' && <VersionsTab />}
      {tab === 'lead' && <Block className="card"><H2>Conveyance charges for trucks / tippers (COM-LDLFT-2)</H2><SlabTable /><P className="small">Lead charges include 13.615% contractor profit and overheads (SoR note).</P></Block>}
      {tab === 'seig' && (
        <Block className="card"><H2>Seigniorage fee – G.O.Ms.No.14, Industries &amp; Commerce (Mines.I)</H2>
          <div className="scroll"><Tbl><THead><Tr><Th>Minor mineral</Th><Th className="n">₹ per cum</Th><Th className="n">₹ per MT</Th></Tr></THead>
            <TBody>{D.seig.map((s) => <Tr key={s.n}><Td>{s.n}</Td><Td className="n">{s.cum ?? '—'}</Td><Td className="n">{s.mt ?? '—'}</Td></Tr>)}</TBody></Tbl></div>
        </Block>
      )}
      {tab === 'lab' && (
        <Block className="card"><H2>Labour rates – SoR 2025-26 (as per I &amp; CAD)</H2><P className="small">{D.labour.length} categories, ₹ per day.</P>
          <div className="grid g2">{cats.map((c) => (
            <div key={c}><H3>{c}</H3><Tbl><TBody>{D.labour.filter((l) => l.c === c).map((l, i) => <Tr key={i}><Td>{l.n}</Td><Td className="n">{inr(l.r, 0)}</Td></Tr>)}</TBody></Tbl></div>
          ))}</div>
        </Block>
      )}
      {tab === 'hire' && <HireTab />}
      {tab === 'cent' && <CenteringTab />}
      {tab === 'allow' && (
        <Block className="card"><H2>Allowances – area, night-time, VVIP and risk (common preamble)</H2>
          <Tbl><TBody>{D.allow.map((a, i) => <Tr key={i}><Td>{a.n}</Td><Td className="n"><b>{a.p}%</b></Td></Tr>)}</TBody></Tbl>
          <Block className="note i">HMWSSB works are within Greater Hyderabad, so the rate analyses carry 40% on the labour component.</Block>
        </Block>
      )}
      {tab === 'stat' && (
        <Block className="card"><H2>Statutory additions (Administrator)</H2>
          <P className="small">Percentages and effective dates used in every General Abstract. Changing a value here affects only estimates prepared after the effective date.</P>
          <Tbl><THead><Tr><Th>Addition</Th><Th>Part</Th><Th className="n">%</Th><Th>Effective from</Th></Tr></THead>
            <TBody>
              {STAT0.map((s) => <Tr key={s.k}><Td>{s.n}</Td><Td>{s.part === 2 ? 'II – reimbursable' : 'III – LS provision'}</Td><Td className="n">{s.p}</Td><Td>{s.eff}</Td></Tr>)}
              <Tr><Td>Seigniorage (SMET 30%, DMET 2%, 10% LS)</Td><Td>II – reimbursable</Td><Td className="n">calc.</Td><Td>2025-26</Td></Tr>
            </TBody></Tbl>
        </Block>
      )}
    </>
  );
}
