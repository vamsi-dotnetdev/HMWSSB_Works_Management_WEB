// Estimate step 4 – Lead chart (Annexure C): at-site rate of each material = conveyance from the source
// (distance bands) − 13.615% OH + basic rate + blasting + crushing + loading / unloading + 10.615% OH & CP.
// The Manager may edit source, lead and charges (tender 2.1.1.3); every edit is logged for the DGM.
import React from 'react';
import { details } from '../../components/Drill.jsx';
import { useStore } from '../../state/store.jsx';
import { D, leadCalc } from '../../lib/estimate.js';
import { inr } from '../../lib/format.js';
import { Block, Btn, H2, H3, Inp, P, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export function SlabTable() {
  return (
    <Tbl>
      {/* headings may wrap, so this table fits a phone screen without pushing the page sideways */}
      <THead><Tr><Th>Lead</Th><Th className="n" style={{ whiteSpace: 'normal' }}>Earth / sand / gravel</Th><Th className="n" style={{ whiteSpace: 'normal' }}>Rubble / stone / coarse agg.</Th></Tr></THead>
      <TBody>
        {D.slab.map((s, i) => <Tr key={i}><Td>Up to {i + 1} km</Td><Td className="n">{inr(s[0])}</Td><Td className="n">{inr(s[1])}</Td></Tr>)}
        <Tr><Td>Every km 5–30 km</Td><Td className="n">18.00</Td><Td className="n">18.00</Td></Tr>
        <Tr><Td>Every km beyond 30 km</Td><Td className="n">15.00</Td><Td className="n">15.00</Td></Tr>
      </TBody>
    </Tbl>
  );
}

// amount added for overheads & contractor profit (10.615%):
// at-site rate − (net conveyance + basic rate + blasting + crushing + loading / unloading)
const ohcp = (x, c) => Math.round((c.site - (c.net + (+x.basic || 0) + c.extra)) * 100) / 100;

export default function LeadChart({ p, upd }) {
  const { toast, setDrill } = useStore();
  // drill-down: the at-site rate calculation of one material
  const calc = (x) => { const c = leadCalc(x); setDrill(details('At-site rate – ' + x.m, [['Source / quarry', x.src], ['Lead', x.km + ' km (' + c.band + ')'], ['Conveyance (COM-LDLFT-2 slabs)', '₹' + inr(c.conv)], ['Less 13.615% overheads', '₹' + inr(c.ded)], ['Net conveyance', '₹' + inr(c.net)], ['Basic rate', '₹' + inr(x.basic)],
    ['Blasting + crushing + loading / unloading', '₹' + inr(c.extra)], ['Subtotal (net conveyance + basic + extra)', '₹' + inr(c.net + x.basic + c.extra)], ['Add 10.615% overheads & contractor profit', '+ ₹' + inr(ohcp(x, c))], ['At-site rate = subtotal × 1.10615', '₹' + inr(c.site)], ['Client lead chart', '₹' + inr(x.xl) + (Math.abs(c.site - x.xl) < 1 ? ' – matches' : ' – differs')]])); };
  const { S } = useStore();
  // Change an editable cell (source, lead km, basic rate, blasting …) and keep a change log:
  // one entry per material and field, holding the standard value and the new value (tender 2.1.1.3 –
  // the Manager may edit source, lead and allowances; the DGM checks these edits at review).
  // Changing the chart after signing removes the signature, so it must be signed again.
  const FIELD = { src: 'Source', km: 'Lead (km)', bl: 'Blasting (₹)', cr: 'Crushing (₹)', lu: 'Loading / unloading (₹)' };
  const set = (i, k, v) => upd((d) => {
    const row = d.lead[i];
    const std = D.lead.find((x) => x.m === row.m) || {};
    row[k] = k === 'src' ? v : +v;
    d.leadLog = (d.leadLog || []).filter((e) => !(e.m === row.m && e.k === k));
    const from = std[k] ?? (k === 'src' ? '' : 0);
    if (String(from) !== String(row[k])) d.leadLog.push({ m: row.m, k, field: FIELD[k] || k, from, to: row[k], by: S.role, at: new Date().toISOString().slice(0, 16).replace('T', ' ') });
    if (d.leadSigned) d.leadSigned = false;
  });
  const num = (i, k, x) => <Inp type="number" min="0" value={x[k] || 0} onChange={(e) => set(i, k, e.target.value)} style={{ width: 72, textAlign: 'right' }} aria-label={k} />;
  return (
    <>
      <Block className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <H2>Lead chart – SoR 2025-26 (Annexure C format)</H2>
          <P className="small" style={{ marginTop: -6 }}>Read each row from left to right: <b>conveyance − 13.615% OH + basic rate + blasting + crushing + loading / unloading + 10.615% OH &amp; CP = at-site rate</b>. The 13.615% is removed because the conveyance slab rates already include overheads; the 10.615% overheads &amp; contractor profit are then added once on the whole amount (× 1.10615). The estimate-preparing officer can edit the source, lead and the extra charges; every dependent rate updates.</P>
        </div>
        {p.leadSigned
          ? <span className="stamp">✔ Reviewed &amp; digitally signed by DGM</span>
          : <Btn className="btn a" data-act="signLead" onClick={() => { upd((d) => { d.leadSigned = true; }); toast('Lead chart signed with DSC'); }}>Sign lead chart (DGM · DSC)</Btn>}
      </Block>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>Material</Th><Th>Source / quarry</Th><Th className="n">Lead (km)</Th><Th>Distance band</Th><Th className="n">Conveyance</Th><Th className="n">Less 13.615% OH</Th><Th className="n">Basic rate</Th><Th className="n">Blasting (₹)</Th><Th className="n">Crushing (₹)</Th><Th className="n">Loading / unloading (₹)</Th><Th className="n" title="10.615% of (conveyance − 13.615% OH + basic rate + extra charges)">Add 10.615% OH &amp; CP</Th><Th className="n">At site incl. OH &amp; CP</Th><Th className="n">Sheet value</Th><Th className="n">Seigniorage /cum</Th></Tr></THead>
        <TBody>
          {p.lead.map((x, i) => {
            const c = leadCalc(x); const same = Math.abs(c.site - x.xl) < 1;
            return (
              <Tr key={i}>
                {/* minWidth: long material names stay readable instead of wrapping word by word */}
                <Td className="drillcell" title="Click to see the calculation" onClick={() => calc(x)} style={{ minWidth: 160 }}>{x.m}</Td>
                <Td><Inp type="text" value={x.src} onChange={(e) => set(i, 'src', e.target.value)} style={{ minWidth: 130 }} /></Td>
                <Td className="n"><Inp type="number" value={x.km} onChange={(e) => set(i, 'km', e.target.value)} style={{ width: 80, textAlign: 'right' }} /></Td>
                <Td>{c.band}</Td><Td className="n">{inr(c.conv)}</Td><Td className="n">− {inr(c.ded)}</Td><Td className="n">{inr(x.basic)}</Td>
                <Td className="n">{num(i, 'bl', x)}</Td><Td className="n">{num(i, 'cr', x)}</Td><Td className="n">{num(i, 'lu', x)}</Td>
                <Td className="n">+ {inr(ohcp(x, c))}</Td>
                <Td className="n"><b>{inr(c.site)}</b></Td>
                <Td className="n">{inr(x.xl)} {same ? <Tag className="tag ok">match</Tag> : <Tag className="tag warn">changed</Tag>}</Td>
                <Td className="n">{inr(x.sg, 0)}</Td>
              </Tr>
            );
          })}
        </TBody>
      </Tbl></div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <Block className="card"><H3>Conveyance slabs used (COM-LDLFT-2)</H3><SlabTable /></Block>
        <Block className="card">
          <H3>Changes to the standard lead chart</H3>
          {(p.leadLog || []).length ? (
            <div className="scroll"><Tbl>
              <THead><Tr><Th>Material</Th><Th>Field</Th><Th>Standard</Th><Th>Changed to</Th><Th>By / when</Th></Tr></THead>
              <TBody>{p.leadLog.map((e, i) => <Tr key={i}><Td>{e.m}</Td><Td>{e.field}</Td><Td>{e.from === '' ? '—' : String(e.from)}</Td><Td><b>{String(e.to)}</b></Td><Td className="small">{e.by} · {e.at}</Td></Tr>)}</TBody>
            </Tbl></div>
          ) : <P className="small">No changes – the lead chart uses the standard sources and leads.</P>}
          <P className="small">These changes are shown to the DGM when the proposal is reviewed. Editing the chart after signing removes the signature – sign it again.</P>
        </Block>
        <Block className="card">
          <H3>Check against the client's lead chart</H3>
          <P>All seven materials reproduce the values in the client's <i>Lead Chart (2)</i> sheet exactly when the leads are left unchanged and no extra charges are added, so the rule above is the one HMWSSB already uses.</P>
          <Block className="note i">To confirm with HMWSSB: whether a lead edit by the Manager needs DGM approval before the estimate can be submitted.</Block>
        </Block>
      </div>
    </>
  );
}
