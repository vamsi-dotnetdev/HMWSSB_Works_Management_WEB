// Master Data – Rate Analysis (tender 2.1.1.4, SRS MD-03): how each standard-data rate is built up –
// materials, labour, machinery, area allowance, overheads & contractor's profit – for the
// 855 analyses in the client's Standard Data 2025-26 ("PH Data" and "Buildings Data" sheets).
// Extracted by scripts/extract-rate-analysis.mjs into src/data/rate-analysis-2025-26.json,
// loaded only when this page opens (kept out of the main bundle).
//
// Versions (tender 2.1.1.4 "historical versions of Master Data, Year & Month wise"): the base version is
// the Standard Data 2025-26 with the July 2025 monthly rates. Every New Data item, Observed Data rate or
// Quotation rate approved by the ENC (Rate Masters → New Data / OD / Quotations) is added to Master Data
// in the month it was approved. "Version as on" shows Master Data as it stood at the end of that month.

import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, Select } from '../../components/common.jsx';
import { inr } from '../../lib/format.js';
import { downloadCSV, printEl } from '../../lib/export.js';
import { loadRateAnalysis } from '../../services/dataService.js';
import { Block, Btn, H1, H2, H3, Inp, Lbl, P, Section, TBody, TFoot, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const PAGE = 40;
const BASE = 'Base: Standard Data 2025-26 · monthly rates July 2025';
const monthOf = (at) => String(at || '').slice(0, 7); // '2026-12-11 10:20' -> '2026-12'
const monthName = (ym) => { const [y, m] = ym.split('-'); return new Date(+y, +m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' }); };

// An approved request (New Data / OD / Quotation) shown as a rate analysis
function approvedToAnalysis(r) {
  const lines = [];
  if (r.od) {
    const sub = (+r.od.mat || 0) + (+r.od.tr || 0) + (+r.od.hd || 0);
    lines.push({ t: 'Observed Data – rate built up at site' });
    lines.push({ t: 'Material at source – ' + (r.od.src || ''), u: r.unit, q: 1, r: +r.od.mat || 0, a: +r.od.mat || 0 });
    lines.push({ t: 'Transportation to site', u: r.unit, q: 1, r: +r.od.tr || 0, a: +r.od.tr || 0 });
    lines.push({ t: 'On-site handling', u: r.unit, q: 1, r: +r.od.hd || 0, a: +r.od.hd || 0 });
    lines.push({ t: 'Sub-total', a: sub });
    lines.push({ t: 'Contingencies', q: (+r.od.ct || 0) / 100, r: sub, a: Math.round(sub * (+r.od.ct || 0)) / 100 });
  } else if (r.quotes && r.quotes.length) {
    lines.push({ t: 'Comparative statement of sealed quotations (lowest adopted)' });
    r.quotes.forEach((q, i) => lines.push({ t: 'L' + (i + 1) + ' – ' + q.v + (q.g ? ' (GST ' + q.g + ')' : ''), u: r.unit, q: 1, r: +q.a, a: +q.a }));
  } else {
    lines.push({ t: 'New data item approved by the ENC', u: r.unit, q: 1, r: r.rate, a: r.rate });
  }
  return { id: 'REQ-' + r.id, src: 'HMWSSB approved data', code: r.id, n: r.item, sub: r.kind, u: r.unit, rate: r.rate, f: {}, lines, approved: r.approvedOn || r.at, by: r.by };
}
const FAC = [['gravel', 'Gravel'], ['sand', 'Sand'], ['metal', 'Metal'], ['bricks', 'Bricks'], ['slab', 'Stone slabs']];
const isHead = (l) => l.a == null && l.q == null && l.r == null && !l.u;
const isOh = (t) => /overhead|contractor/i.test(t || '');
const isArea = (t) => /area allowance/i.test(t || '');

export default function RateAnalysis() {
  const { S } = useStore();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [src, setSrc] = useState('');
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState(null);

  useEffect(() => {
    let live = true;
    loadRateAnalysis().then((d) => { if (live) setData(d); }).catch(() => { if (live) setErr('The rate analysis data could not be loaded.'); });
    return () => { live = false; };
  }, []);

  // published requests (approved by the ENC) are part of Master Data from the month they were approved
  const approved = (S.requests || []).filter((r) => r.step >= 6).map(approvedToAnalysis);
  const months = [...new Set(approved.map((x) => monthOf(x.approved)))].sort();
  const [asOn, setAsOn] = useState(''); // '' = latest version
  const all = data ? [...approved.filter((x) => !asOn || monthOf(x.approved) <= asOn), ...data.items] : [];
  const items = all;
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((x) => (!src || x.src === src) && words.every((w) => ((x.code || '') + ' ' + x.n + ' ' + (x.sub || '') + ' ' + x.u).toLowerCase().includes(w)));
  }, [items, q, src]);
  useEffect(() => { setPage(0); }, [q, src]);
  const cur = items.find((x) => x.id === sel) || null;
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const shown = found.slice(page * PAGE, page * PAGE + PAGE);

  if (err) return <><H1>Master Data – Rate Analysis</H1><Block className="note bad">{err}</Block></>;
  if (!data) return <><H1>Master Data – Rate Analysis</H1><P className="small">Loading 855 rate analyses…</P></>;

  return (
    <>
      <H1>Master Data – Rate Analysis</H1>
      <P className="sub">Every rate in the Standard Data is worked out from its parts: material, labour and machinery quantities × their rates, plus area allowance and overheads &amp; contractor’s profit. Search an item and click it to see exactly how its rate is made.</P>
      <div className="kpis">
        <Kpi k="k5" icon="doc" label="Rate analyses" value={items.length} small={'Standard Data ' + (S.sorYear || '2025-26')} />
        <Kpi k="k2" icon="pipe" label="Public Health" value={items.filter((x) => x.src === 'Public Health').length} small="PH Data sheet" />
        <Kpi k="k3" icon="shield" label="Buildings" value={items.filter((x) => x.src === 'Buildings').length} small="Buildings Data sheet" />
        <Kpi k="k4" icon="pen" label="HMWSSB approved data" value={approved.length} small="New data / OD / quotations approved by ENC" />
      </div>
      <Block className="card" style={{ marginBottom: 14 }}>
        <H3 style={{ marginTop: 0 }}>Master Data versions</H3>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Version</Th><Th>What it contains</Th><Th className="n">Items</Th></Tr></THead>
          <TBody>
            <Tr><Td>{BASE}</Td><Td>{data.meta.file} – PH Data and Buildings Data sheets</Td><Td className="n">{data.items.length}</Td></Tr>
            {months.map((m) => { const add = approved.filter((x) => monthOf(x.approved) === m); return <Tr key={m}><Td>Additions – {monthName(m)}</Td><Td>{add.map((x) => x.code + ' ' + x.n).join('; ')}</Td><Td className="n">+{add.length}</Td></Tr>; })}
          </TBody>
        </Tbl></div>
        {!months.length && <P className="small">No new data, OD or quotation rate has been approved by the ENC yet. Approved items are added here automatically (Rate Masters → New Data / OD / Quotations).</P>}
      </Block>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.25fr)', alignItems: 'start' }}>
        <Section className="card w">
          <Block className="row" style={{ alignItems: 'flex-end' }}>
            <Lbl className="f" style={{ flex: 1, minWidth: 200 }}>Search code or description
              <Inp type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. M20 concrete, jointing 300 mm, BLD-CSTN-3" />
            </Lbl>
            <Lbl className="f" style={{ width: 170 }}>Data sheet
              <Select value={src} onChange={setSrc} options={[['', 'All'], ['Public Health', 'Public Health'], ['Buildings', 'Buildings'], ['HMWSSB approved data', 'HMWSSB approved data']]} />
            </Lbl>
            <Lbl className="f" style={{ width: 230 }}>Version as on
              <Select value={asOn} onChange={setAsOn} options={[['', 'Latest (all approved data)'], ...months.slice().reverse().map((m) => [m, 'End of ' + monthName(m)])]} />
            </Lbl>
          </Block>
          <P className="small">{found.length} of {items.length} analyses{q || src ? ' match' : ''}.</P>
          <div className="scroll" style={{ maxHeight: 620 }}><Tbl>
            <THead><Tr><Th>Code</Th><Th>Description</Th><Th>Unit</Th><Th className="n">Rate (₹)</Th></Tr></THead>
            <TBody>{shown.map((x) => (
              <Tr key={x.id} className="click" onClick={() => setSel(x.id)} style={sel === x.id ? { background: '#eef5fd' } : undefined}>
                <Td style={{ whiteSpace: 'nowrap' }}>{x.code || '—'}<br /><span className="small">{x.src}</span></Td>
                <Td>{x.n.length > 110 ? x.n.slice(0, 110) + '…' : x.n}{x.sub && <><br /><b className="small" style={{ color: 'var(--ink, #223)' }}>{x.sub}</b></>}</Td>
                <Td>{x.u}</Td><Td className="n">{inr(x.rate)}</Td>
              </Tr>
            ))}</TBody>
          </Tbl></div>
          {!found.length && <P className="small">Nothing found. Try fewer words.</P>}
          {pages > 1 && (
            <Block className="row" style={{ marginTop: 8, alignItems: 'center' }}>
              <Btn className="btn sm" disabled={page === 0} onClick={() => setPage(page - 1)}>‹ Previous</Btn>
              <span className="small">Page {page + 1} of {pages}</span>
              <Btn className="btn sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next ›</Btn>
            </Block>
          )}
        </Section>

        <Section className="card w" id="raDetail">
          {cur ? <Detail x={cur} meta={data.meta} /> : (
            <Block className="note i" style={{ margin: 0 }}>Click an item on the left to see its rate analysis.<br /><br />
              <b>How to read it:</b> A. Materials and B. Labour are “quantity × rate = amount”. Then the area allowance is added on labour, then overheads &amp; contractor’s profit (10.615%) on the total. The last line is the rate per unit used in the SoR.</Block>
          )}
        </Section>
      </div>
    </>
  );
}

function Detail({ x, meta }) {
  const csv = () => downloadCSV([
    ['Rate analysis'], ['Code', x.code || ''], ['Description', x.n], ...(x.sub ? [['Size / variant', x.sub]] : []), ['Source', x.approved ? 'Request ' + x.code + ', approved by ENC on ' + x.approved : 'Standard Data 2025-26 – ' + x.src + ' Data, row ' + x.row], [],
    ['Particulars', 'Unit', 'Quantity', 'Rate (Rs)', 'Amount (Rs)'],
    ...x.lines.map((l) => [l.t, l.u || '', l.q ?? '', l.r ?? '', l.a ?? '']),
    [], ['Rate per ' + x.u, '', '', '', x.rate],
    ...(Object.keys(x.f).length ? [[], ['Seigniorage factors per ' + x.u], ...FAC.filter(([k]) => x.f[k]).map(([k, n]) => [n, x.f[k]])] : []),
  ], 'rate-analysis-' + (x.code || x.id).replace(/\W+/g, '-') + (x.sub ? '-' + x.sub.replace(/\W+/g, '-').slice(0, 30) : '') + '.csv');

  return (
    <>
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <Tag className="tag">{x.code || 'No code'}</Tag> <Tag className="tag mute">{x.src}</Tag>
          <H2 style={{ margin: '8px 0 4px', padding: 0, border: 0, fontSize: 17 }}>{x.sub || 'Rate analysis'}</H2>
          <P className="small" style={{ margin: 0 }}>{x.n}</P>
        </div>
        <Block className="row">
          <Btn className="btn sm" onClick={csv}>Download (Excel CSV)</Btn>
          <Btn className="btn sm" onClick={() => { const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); printEl({ innerHTML: '<h2>Rate analysis – ' + esc(x.code || '') + (x.sub ? ' – ' + esc(x.sub) : '') + '</h2><p>' + esc(x.n) + '</p>' + document.getElementById('raPrint').innerHTML }); }}>Print</Btn>
        </Block>
      </Block>
      <div id="raPrint">
        <div className="scroll" style={{ marginTop: 10 }}><Tbl>
          <THead><Tr><Th>Particulars</Th><Th>Unit</Th><Th className="n">Quantity</Th><Th className="n">Rate (₹)</Th><Th className="n">Amount (₹)</Th></Tr></THead>
          <TBody>{x.lines.map((l, i) => isHead(l)
            ? <Tr key={i}><Td colSpan={5} style={{ fontWeight: 600, background: '#f4f8fc' }}>{l.t}</Td></Tr>
            : <Tr key={i} style={isOh(l.t) || isArea(l.t) ? { background: '#fffaf0' } : !l.t && l.a != null ? { fontWeight: 600 } : undefined}>
                <Td>{l.t || (l.a != null ? 'Sub-total' : '')}</Td><Td>{l.u || ''}</Td>
                <Td className="n">{l.q == null ? '' : (isOh(l.t) || isArea(l.t)) && l.q < 1 ? +(l.q * 100).toFixed(3) + '%' : l.q}</Td>
                <Td className="n">{l.r == null ? '' : inr(l.r)}</Td><Td className="n">{l.a == null ? '' : inr(l.a)}</Td>
              </Tr>)}
          </TBody>
          <TFoot><Tr><Th colSpan={4}>Rate per {x.u}</Th><Th className="n">₹{inr(x.rate)}</Th></Tr></TFoot>
        </Tbl></div>
        {Object.keys(x.f).length > 0 && (
          <Block className="note i">Seigniorage factors per {x.u}: {FAC.filter(([k]) => x.f[k]).map(([k, n]) => n + ' ' + x.f[k] + ' cum').join(' · ')}. These quantities × the mineral rates give the seigniorage charge (Seigniorage step of the estimate).</Block>
        )}
        <P className="small">{x.approved
          ? <>Source: request {x.code} raised by the {x.by}, approved by the ENC on {x.approved} – Master Data addition of {monthName(monthOf(x.approved))}.</>
          : <>Source: {meta.file} – {x.src} Data sheet, row {x.row}. Overheads &amp; contractor’s profit and area allowance rows are shaded.</>}</P>
      </div>
    </>
  );
}
