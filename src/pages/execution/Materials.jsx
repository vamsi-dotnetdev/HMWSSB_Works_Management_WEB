// Materials (IMS / Stores): gate passes vs e-MBook usage, returns, over-consumption, indent closure

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { WorkBar, useWork } from '../../components/ExecCommon.jsx';
import { Field, Select } from '../../components/common.jsx';
import { materials, scheduleA, lineLabel, rateFor } from '../../lib/execution.js';
import { printEl } from '../../lib/export.js';
import { newExec } from '../../lib/seedExec.js';
import { details, measDrill } from '../../components/Drill.jsx';
import { ITEMS } from '../../lib/estimate.js';
import { inr, now } from '../../lib/format.js';
import { Block, Btn, H2, Inp, P, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// Gate passes drawn under the section in IMS (sample; fetched from the Stores module in production) – tender 2.1.2.2
function imsPasses(p) {
  const sec = (p.section || 'Section').replace(/^Section\s*/, '');
  return scheduleA(p).filter((r) => /^(di_k7|di_k9|hdpe_sup|sv_di|bfv_di|gasket|mh_cover|ms_pipe|rcc_)/.test(r.item)).map((r, i) => ({
    gp: 'GP/ST-4/2026/' + (1300 + i * 7), indent: 'IND/S-' + sec + '/2026/' + (410 + i), key: r.key, issued: Math.round(r.q * 0.5), dc: 'DC/2026/' + (5100 + i * 3),
    po: 'PO/HMW/2026/0' + (470 + i), batch: 'B-' + (r.size || '0') + '-11' + i, date: '2026-11-' + String(10 + i).padStart(2, '0'),
  }));
}

export default function Materials() {
  const { p, updW } = useWork();
  const { toast, setDrill } = useStore();
  const [ret, setRet] = useState({});
  const [q, setQ] = useState('');
  const [show7f, setShow7f] = useState(false);
  const [rec, setRec] = useState(null);
  const ref7f = React.useRef(null);
  if (!p) return <WorkBar title="Materials (IMS)" />;
  const rows = materials(p);
  const linked = new Set(((p.exec && p.exec.gp) || []).map((g) => g.gp));
  const avail = imsPasses(p).filter((g) => !linked.has(g.gp) && (!q || (g.gp + ' ' + g.indent).toLowerCase().includes(q.toLowerCase())));
  // drill-down: gate pass details, and the e-MBook entries behind 'Used'
  const usedDrill = (g) => { const [item, size, ang] = g.key.split('|'); setDrill(measDrill(p, 'Used in e-MBook – ' + lineLabel({ item, size, ang: ang || undefined }), (p.exec ? p.exec.meas : []).filter((m) => m.key === g.key))); };
  const gpDrill = (g) => { const [item, size, ang] = g.key.split('|'); setDrill(details('Gate pass ' + g.gp, [['Work', p.id + ' – ' + p.name], ['Indent', g.indent], ['Material', lineLabel({ item, size, ang: ang || undefined })], ['Issued', inr(g.issued) + ' ' + ITEMS[item].u], ['Used (e-MBook)', inr(g.used)], ['Returned', inr(g.ret || 0)], ['Balance', inr(g.bal)], ['Status', g.over ? 'Over-consumption – flagged to Manager' : g.closed ? 'Indent closed ' + g.closed : g.bal > 0 ? 'Return note due' : 'Balanced'], ['PO', g.po], ['DC', g.dc], ['Batch', g.batch], ['HSN', g.hsn], ['Supplier contact', g.contact], g.recovery && ['Recovery proposed', '₹' + inr(g.recovery.amt, 0) + ' – ' + g.recovery.reason]])); };
  const link = (g) => { updW((x) => { x.exec = x.exec || newExec(x); x.exec.gp.push({ ...g, ret: 0, hsn: '7303', contact: 'Supplier service desk 040-2700 0000 (sample)' }); }); toast('Gate pass ' + g.gp + ' linked – issued materials fetched from IMS'); };
  return (
    <>
      <WorkBar title="Materials (IMS)" sub="Material issued from Stores on gate passes is matched with quantities used in the e-MBook. Unused stock needs a return indent; over-consumption is flagged." />
      <Block className="card">
        <H2>Gate passes for this work (from IMS)</H2>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Gate pass · indent</Th><Th>Material</Th><Th className="n">Issued</Th><Th className="n">Used (e-MBook)</Th><Th className="n">Returned</Th><Th className="n">Balance</Th><Th>Status</Th><Th>Traceability</Th><Th></Th></Tr></THead>
          <TBody>
            {rows.length ? rows.map((g, i) => {
              const [item, size, ang] = g.key.split('|');
              return (
                <Tr key={g.gp} className="click" onClick={(ev) => { if (!ev.target.closest('button,input')) gpDrill(g); }}>
                  <Td className="small"><b>{g.gp}</b><br />{g.indent}</Td>
                  <Td>{lineLabel({ item, size, ang: ang || undefined })}</Td>
                  <Td className="n">{inr(g.issued)} {ITEMS[item].u}</Td><Td className="n drillcell" title="Click to see the e-MBook entries" onClick={(ev) => { ev.stopPropagation(); usedDrill(g); }}>{inr(g.used)}</Td><Td className="n">{inr(g.ret || 0)}</Td><Td className="n">{inr(g.bal)}</Td>
                  <Td>{g.over ? <Tag className="tag acc">Over-consumption</Tag> : g.closed ? <Tag className="tag ok">Indent closed</Tag> : g.bal > 0 ? <Tag className="tag warn">Return note due</Tag> : <Tag className="tag ok">Balanced</Tag>}</Td>
                  <Td className="small">{g.po} · {g.dc || 'DC/2026/' + g.gp.slice(-4)} · batch {g.batch} · HSN {g.hsn}<br />{g.contact}{g.recovery && <><br /><Tag className="tag acc">Recovery proposed ₹{inr(g.recovery.amt, 0)}</Tag> {g.recovery.reason}</>}</Td>
                  <Td>
                    {g.bal > 0 && !g.closed && <Block className="row" style={{ gap: 4, flexWrap: 'nowrap' }}><Inp type="number" style={{ width: 80, minHeight: 32 }} value={ret[i] ?? g.bal} onChange={(e) => setRet({ ...ret, [i]: e.target.value })} aria-label="Return quantity" /><Btn className="btn sm" onClick={() => { const v = +(ret[i] ?? g.bal); updW((x) => { const y = x.exec.gp[i]; y.ret = (y.ret || 0) + v; y.retNo = 'RET/ST-4/2026/' + (300 + i); }); toast('Return indent recorded – Stores 7/F account updated'); }}>Return</Btn></Block>}
                    {g.bal <= 0 && !g.over && !g.closed && <Btn className="btn sm g" onClick={() => { updW((x) => { x.exec.gp[i].closed = now(); }); toast('Indent closed in the Stores module'); }}>Close indent</Btn>}
                    {g.over && <span className="small">Flagged to Manager</span>}
                    {!g.recovery && <Btn className="btn sm" style={{ marginTop: 4 }} onClick={() => setRec({ i, qty: '', reason: '' })}>Propose recovery</Btn>}
                  </Td>
                </Tr>
              );
            }) : <Tr><Td colSpan={9}>No gate passes linked yet.</Td></Tr>}
          </TBody>
        </Tbl></div>
      </Block>
      {rec && (() => { const g = rows[rec.i]; const amt = (+rec.qty || 0) * rateFor(p, g.key); return (
        <Block className="card" style={{ marginTop: 14 }}>
          <H2>Propose recovery – sub-standard material ({g.gp})</H2>
          <div className="builder">
            <Field label="Quantity found sub-standard"><Inp type="number" value={rec.qty} onChange={(e) => setRec({ ...rec, qty: e.target.value })} /></Field>
            <Field label="Reason / test reference" style={{ gridColumn: 'span 3' }}><Inp type="text" value={rec.reason} onChange={(e) => setRec({ ...rec, reason: e.target.value })} placeholder="e.g. Pipes failed hydraulic test – report QC/2026/118" /></Field>
            <Btn className="btn a" disabled={!(+rec.qty > 0) || !rec.reason.trim()} onClick={() => { updW((x) => { x.exec.gp[rec.i].recovery = { qty: +rec.qty, amt: Math.round(amt), reason: rec.reason, at: now() }; }); toast('Recovery of ₹' + inr(amt, 0) + ' proposed against the supplier'); setRec(null); }}>Propose recovery of ₹{inr(amt, 0)}</Btn>
            <Btn className="btn" onClick={() => setRec(null)}>Cancel</Btn>
          </div>
          <P className="small">Supplier and service contact are taken from the Stores traceability (PO, DC, batch, HSN) of this gate pass.</P>
        </Block>); })()}
      <Block className="card" style={{ marginTop: 14 }}>
        <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <H2 style={{ margin: 0 }}>7/F account – material account of the work</H2>
          <Block className="row" style={{ gap: 6 }}>
            <Btn className="btn sm p" onClick={() => setShow7f(!show7f)}>{show7f ? 'Hide' : 'Generate 7/F account'}</Btn>
            {show7f && <Btn className="btn sm" onClick={() => { if (!printEl(ref7f.current)) toast('Allow pop-ups to print'); }}>Print</Btn>}
          </Block>
        </Block>
        {show7f && <div ref={ref7f} style={{ marginTop: 10 }}>
          <P className="small" style={{ marginTop: 0 }}><b>{p.id}</b> · {p.name} · {p.agr ? p.agr.no : ''} · prepared {now()}</P>
          <div className="scroll"><Tbl>
            <THead><Tr><Th>Material</Th><Th>Gate pass (receipt)</Th><Th className="n">Received</Th><Th className="n">Used (e-MBook)</Th><Th>Return indent</Th><Th className="n">Returned</Th><Th className="n">Balance</Th></Tr></THead>
            <TBody>{rows.map((g) => { const [item, size, ang] = g.key.split('|'); return (
              <Tr key={g.gp} className="click" onClick={() => gpDrill(g)}><Td>{lineLabel({ item, size, ang: ang || undefined })}</Td><Td className="small">{g.gp}<br />{g.indent}</Td><Td className="n">{inr(g.issued)}</Td><Td className="n drillcell" onClick={(ev) => { ev.stopPropagation(); usedDrill(g); }}>{inr(g.used)}</Td>
                <Td className="small">{g.ret ? 'RI/' + g.indent.split('/').pop() : '—'}</Td><Td className="n">{inr(g.ret || 0)}</Td><Td className="n">{inr(g.bal)}</Td></Tr>); })}</TBody>
          </Tbl></div>
          <P className="small">Returned quantities are fetched from the Stores return indents. On approval the 7/F account is passed to the IMS indent closure screen.</P>
        </div>}
      </Block>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <Block className="card">
          <H2>Link a gate pass</H2>
          <P className="small" style={{ marginTop: 0 }}>Gate passes of all indents drawn under {p.section || 'this section'} are fetched from IMS. Search by gate pass or indent number and link it; the issued materials come across automatically.</P>
          <Field label="Search gate pass / indent no."><Inp type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. GP/ST-4/2026/13" /></Field>
          <div className="scroll" style={{ marginTop: 8 }}><Tbl>
            <THead><Tr><Th>Gate pass · indent</Th><Th>Material</Th><Th className="n">Issued</Th><Th>Date</Th><Th></Th></Tr></THead>
            <TBody>{avail.length ? avail.map((g) => { const [item, size, ang] = g.key.split('|'); return (
              <Tr key={g.gp}><Td className="small"><b>{g.gp}</b><br />{g.indent}</Td><Td className="small">{lineLabel({ item, size, ang: ang || undefined })}</Td><Td className="n">{inr(g.issued)} {ITEMS[item].u}</Td><Td className="small">{g.date}</Td>
                <Td><Btn className="btn sm p" onClick={() => link(g)}>Link</Btn></Td></Tr>); })
              : <Tr><Td colSpan={5}>No unlinked gate passes{q ? ' match the search' : ''}.</Td></Tr>}</TBody>
          </Tbl></div>
        </Block>
        <Block className="card">
          <H2>Why it matters</H2>
          <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
            <li>Each material is traceable by PO, DC, batch and HSN, with the supplier's service contact for repairs within the defect liability period.</li>
            <li>Sub-standard material found later can be recovered from the supplier.</li>
            <li>Returns flow into the Stores 7/F account and the indent closure screen.</li>
            <li>Material issued to a work is shown on the GIS map against the pipeline, valve or manhole it was used for.</li>
          </ul>
        </Block>
      </div>
    </>
  );
}
