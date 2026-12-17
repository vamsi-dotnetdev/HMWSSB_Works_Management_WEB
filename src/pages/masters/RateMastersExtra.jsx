// Extra rate-master tabs: monthly rates, SoR versions & import (the agency master is now its own page: pages/tender/Agencies.jsx)

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { MONTHLY } from '../../lib/execution.js';
import { monthlyRates, SOR_VERSIONS } from '../../lib/masters.js';
import { inr, now } from '../../lib/format.js';
import { downloadCSV } from '../../lib/export.js';
import { Block, Btn, H2, Inp, Lbl, P, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export function MonthlyTab() {
  const { S, update, toast, setDrill } = useStore();
  const trend = (r) => setDrill({ title: 'Monthly rates – ' + r.n, sub: 'Change of the rate against the TS month (' + MONTHLY.months[0] + '). Price adjustment applies only to the part beyond ±5%.', cols: [{ h: 'Month' }, { h: 'Rate (₹ / ' + r.u + ')', n: true }, { h: 'Change from TS month', n: true }, { h: 'Beyond ±5%', n: true }],
    rows: r.rates.map((x, i) => { const v = r.rates[0] ? ((x - r.rates[0]) / r.rates[0]) * 100 : 0; return { c: [MONTHLY.months[i], inr(x), (v > 0 ? '+' : '') + inr(v) + '%', Math.abs(v) > 5 ? (v > 0 ? '+' : '') + inr(v - Math.sign(v) * 5) + '%' : '—'] }; }) });
  const rows = monthlyRates();
  const published = S.published || [];
  return (
    <Block className="card">
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H2 style={{ margin: 0, padding: 0, border: 0 }}>Monthly rates – cement, steel and public-health items</H2>
        <Block className="row" style={{ gap: 6 }}>
          <Btn className="btn sm" onClick={() => downloadCSV([['Material', 'Unit', ...MONTHLY.months], ...rows.map((r) => [r.n, r.u, ...r.rates])], 'monthly-rates.csv')}>Export Excel (CSV)</Btn>
          <Btn className="btn sm p" data-act="publishRates" onClick={() => { update((s) => { s.published = [...(s.published || []), { m: 'Nov 2026', at: now() }]; s.events = [...(s.events || []), { id: 'ev' + Date.now(), t: 'Monthly rates for Nov 2026 published by the Administrator', at: now(), to: 'all' }]; }); toast('Nov 2026 monthly rates published – engineers notified'); }}>Publish Nov 2026 rates</Btn>
        </Block>
      </Block>
      <div className="scroll" style={{ marginTop: 12 }}><Tbl>
        <THead><Tr><Th>Material</Th><Th>Unit</Th>{MONTHLY.months.map((m) => <Th key={m} className="n">{m}</Th>)}</Tr></THead>
        <TBody>{rows.map((r) => <Tr key={r.n} className="click" onClick={() => trend(r)}><Td>{r.n}</Td><Td>{r.u}</Td>{r.rates.map((x, i) => <Td key={i} className="n">{inr(x)}</Td>)}</Tr>)}</TBody>
      </Tbl></div>
      {published.length > 0 && <Block className="note ok">Published: {published.map((x) => x.m + ' (' + x.at + ')').join(', ')}</Block>}
      <P className="small">Sample month-wise rates for the prototype (DI pipe base = SoR 2025-26). Stored month-wise and never overwritten; price adjustment reads the month 28 days before each recording.</P>
    </Block>
  );
}

export function VersionsTab() {
  const { toast } = useStore();
  const [file, setFile] = useState('');
  return (
    <div className="grid g2">
      <Block className="card">
        <H2>SoR versions</H2>
        <Tbl><THead><Tr><Th>Year</Th><Th>Status</Th><Th>Published</Th><Th>Addendums</Th></Tr></THead>
          <TBody>{SOR_VERSIONS.map((v) => <Tr key={v.y}><Td><b>{v.y}</b></Td><Td><Tag className={'tag ' + (v.status === 'Current' ? 'ok' : 'mute')}>{v.status}</Tag></Td><Td>{v.pub}</Td><Td className="small">{v.addenda.length ? v.addenda.map((a) => <div key={a.n}>{a.n} · eff. {a.eff}</div>) : '—'}</Td></Tr>)}</TBody>
        </Tbl>
        <P className="small">Published versions are read-only. Archived years stay available for estimates prepared on them. Only 2025-26 rates are loaded in this prototype.</P>
      </Block>
      <Block className="card">
        <H2>Import SoR / Master Data from Excel</H2>
        <P className="small" style={{ marginTop: 0 }}>The Administrator uploads the department workbook (same layout as the client's “Data 2025-26 July 2025” file). The import is validated before publishing.</P>
        <Lbl className="f">Workbook (.xls / .xlsx)<Inp type="file" accept=".xls,.xlsx" onChange={(e) => setFile(e.target.files[0] ? e.target.files[0].name : '')} /></Lbl>
        <Btn className="btn p" style={{ marginTop: 10 }} disabled={!file} onClick={() => toast('Validation started for ' + file)}>Validate &amp; import</Btn>
        {file && (
          <Block className="note i" style={{ marginTop: 10 }}>
            <b>Validation report (demo)</b> – {file}<br />
            KEY DATA MAIN, PH Data, Material Data, Lead Chart, Conveyance, Seigniorage and Labour sheets found · 55 items with 418 size-wise rates mapped · 0 errors · 2 warnings (MS Pipes sheet header says 2024-25; RCC rates are ex-factory).
            <br /><Btn className="btn sm g" style={{ marginTop: 8 }} onClick={() => toast('Imported as Addendum 2 – pending approval before publishing')}>Save as addendum (pending approval)</Btn>
          </Block>
        )}
      </Block>
    </div>
  );
}
