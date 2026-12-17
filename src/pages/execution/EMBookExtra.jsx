// e-MBook extras: steel pre-measurement (bar dia in mm), right-side page drawings and GIS update

import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Field, Select } from '../../components/common.jsx';
import { lineLabel, scheduleA } from '../../lib/execution.js';
import { useRealMap, useLayer, L, dotIcon } from '../../components/RealMap.jsx';
import { routeOf, routeLen, subRoute } from '../../lib/geo.js';
import { inr, now, uid, r2 } from '../../lib/format.js';
import { Block, Btn, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const BARS = ['8', '10', '12', '16', '20', '25', '32'];
export const barKgPerM = (d) => r2((d * d) / 162); // standard unit weight of steel bar, kg per metre

export function SteelTab({ p, updW }) {
  const { toast, setDrill } = useStore();
  const [s, setS] = useState({ member: 'Valve chamber roof slab', dia: '12', nos: 24, len: 2.4 });
  const list = p.exec.steel || [];
  const kg = r2(barKgPerM(+s.dia) * (+s.nos || 0) * (+s.len || 0));
  const total = list.reduce((a, x) => a + x.kg, 0);
  // drill-down: steel by bar diameter and by member
  const byDia = () => { const m = new Map(); list.forEach((x) => { const v = m.get(x.dia) || { n: 0, kg: 0, members: new Set() }; v.n += +x.nos || 0; v.kg += x.kg; v.members.add(x.member); m.set(x.dia, v); });
    setDrill({ title: 'Steel by bar diameter – ' + p.id, cols: [{ h: 'Bar (mm)' }, { h: 'Members' }, { h: 'Nos', n: true }, { h: 'Weight (kg)', n: true }], rows: [...m.entries()].sort((a, b) => a[0] - b[0]).map(([d, v]) => ({ c: [d + ' mm', [...v.members].join(', '), v.n, inr(v.kg)] })), foot: ['Total', '', '', inr(total)] }); };
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)' }}>
      <Section className="hl">
        <H2>Steel pre-measurement</H2>
        <P className="small" style={{ marginTop: -6 }}>Reinforcement is measured before concreting. Weight = d² / 162 kg per metre × number of bars × length.</P>
        <div className="grid">
          <Field label="RCC member"><Inp type="text" value={s.member} onChange={(e) => setS({ ...s, member: e.target.value })} /></Field>
          <div className="grid g3">
            <Field label="Bar dia (mm)" req><Select className="dd" value={s.dia} onChange={(v) => setS({ ...s, dia: v })} options={BARS.map((b) => [b, b + ' mm'])} /></Field>
            <Field label="No. of bars"><Inp type="number" value={s.nos} onChange={(e) => setS({ ...s, nos: e.target.value })} /></Field>
            <Field label="Length / bar (m)"><Inp type="number" step="any" value={s.len} onChange={(e) => setS({ ...s, len: e.target.value })} /></Field>
          </div>
          <P className="small" style={{ margin: 0 }}>{s.dia} mm bar = {inr(barKgPerM(+s.dia), 3)} kg/m · this entry <b>{inr(kg)} kg</b></P>
          <Btn className="btn p" disabled={kg <= 0} onClick={() => { updW((x) => { x.exec.steel = [...(x.exec.steel || []), { id: uid(), ...s, dia: +s.dia, kg, at: now() }]; }); toast('Steel pre-measurement recorded: ' + inr(kg) + ' kg'); }}>Record steel</Btn>
        </div>
      </Section>
      <Section className="card">
        <H2>Steel measurements</H2>
        <div className="scroll"><Tbl>
          <THead><Tr><Th>Member</Th><Th>Bar</Th><Th className="n">Nos</Th><Th className="n">Length (m)</Th><Th className="n">Weight (kg)</Th><Th>When</Th></Tr></THead>
          <TBody>{list.length ? list.map((x) => <Tr key={x.id}><Td>{x.member}</Td><Td><span className="size">{x.dia} mm</span></Td><Td className="n">{x.nos}</Td><Td className="n">{x.len}</Td><Td className="n">{inr(x.kg)}</Td><Td className="small">{x.at}</Td></Tr>) : <Tr><Td colSpan={6}>No steel measured yet.</Td></Tr>}
            <Tr className="tot click" onClick={byDia} title="Click for the break-up by bar diameter"><Td colSpan={4}>Total steel</Td><Td className="n">{inr(total)} kg</Td><Td></Td></Tr></TBody>
        </Tbl></div>
      </Section>
    </div>
  );
}

// lengths of pipe stretches: planned (Schedule A), laid & checked, recorded awaiting check
export function execLengths(p) {
  const PIPE = /^(di_k7|di_k9|hdpe_sup|lay_small)$/;
  const pipes = p.exec.meas.filter((m) => PIPE.test(m.item));
  return {
    plan: scheduleA(p).filter((r) => PIPE.test(r.item)).reduce((s, r) => s + r.q, 0),
    done: pipes.filter((m) => m.chk.dgm).reduce((s, m) => s + (m.L || 0), 0),
    pend: pipes.filter((m) => !m.chk.dgm).reduce((s, m) => s + (m.L || 0), 0),
  };
}

export function DrawingsTab({ p, updW }) {
  const { toast } = useStore();
  const e = p.exec;
  const pipes = e.meas.filter((m) => /^(di_k7|di_k9|hdpe_sup|lay_small)$/.test(m.item));
  const stale = (e.gisCount || 0) !== e.meas.length;
  const PIPE = /^(di_k7|di_k9|hdpe_sup|lay_small)$/;
  const plan = scheduleA(p).filter((r) => PIPE.test(r.item)).reduce((s, r) => s + r.q, 0);
  const done = pipes.filter((m) => m.chk.dgm).reduce((s, m) => s + (m.L || 0), 0);
  const pend = pipes.filter((m) => !m.chk.dgm).reduce((s, m) => s + (m.L || 0), 0);
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }}>
      <Section className="card">
        <H2>Right-side page – GIS layout of executed stretches</H2>
        <ExecMap p={p} plan={plan} done={done} pend={pend} />
        <P className="small">On the real map: blue = laid and checked ({inr(done, 0)} m), orange = recorded, awaiting check ({inr(pend, 0)} m), grey = still to be laid (of {inr(plan, 0)} m in Schedule A). The route is a sample position; in the system it comes from the proposal's GIS layout. Valves and manholes recorded on the right-side page are shown as points in the HMWSSB GIS.</P>
        <Block className={'note ' + (stale ? 'bad' : 'ok')}>{stale ? `GIS not yet updated with ${e.meas.length - (e.gisCount || 0)} new e-MBook entries – CDC recommends payment only after the update.` : `GIS updated on ${e.gisAt || '—'} with all e-MBook entries.`}</Block>
        <Btn className="btn p" data-act="gisUpdate" disabled={!stale} onClick={() => { updW((y) => { y.exec.gisCount = y.exec.meas.length; y.exec.gisAt = now(); }); toast('GIS updated from e-MBook drawings'); }}>Update GIS from e-MBook</Btn>
      </Section>
      <Section className="card">
        <H2>Drawings &amp; calculations</H2>
        {(e.drawings || []).map((d) => <div key={d.id} className="chk"><Tag className="tag">{d.kind}</Tag><span>{d.name}<br /><span className="small">{d.ref} · {d.at}</span></span></div>)}
        <Upload p={p} updW={updW} />
      </Section>
    </div>
  );
}

// Work route on the real map, split into checked / awaiting check / to be laid
export function ExecMap({ p, plan, done, pend, height = 320 }) {
  const route = routeOf(p);
  const [box, map] = useRealMap(route[0], 16);
  useLayer(map, (g) => {
    const len = routeLen(route); const tot = Math.max(plan, done + pend, 1);
    const a = (done / tot) * len, b = Math.min(len, ((done + pend) / tot) * len);
    L.polyline(route, { color: '#94a3b8', weight: 7, opacity: 0.8, dashArray: '2 10', lineCap: 'round' }).addTo(g).bindTooltip('To be laid');
    if (a > 0) L.polyline(subRoute(route, 0, a), { color: '#0f68c9', weight: 8, lineCap: 'round' }).addTo(g).bindTooltip('Laid & checked');
    if (b > a) L.polyline(subRoute(route, a, b), { color: '#f97316', weight: 8, lineCap: 'round' }).addTo(g).bindTooltip('Recorded, awaiting check');
    L.marker(route[0], { icon: dotIcon('#0b3d91', 16) }).addTo(g).bindTooltip('Start');
    L.marker(route[route.length - 1], { icon: dotIcon('#64748b', 14) }).addTo(g).bindTooltip('End');
    map.fitBounds(L.latLngBounds(route), { padding: [30, 30], maxZoom: 17 });
  }, [p.id, plan, done, pend]);
  return <div ref={box} className="rmap" style={{ height }} role="application" aria-label="Executed stretches on the map" />;
}

function Upload({ p, updW }) {
  const { toast } = useStore();
  const [d, setD] = useState({ kind: 'Sketch / drawing', ref: '', name: '' });
  return (
    <div className="grid" style={{ marginTop: 10 }}>
      <Field label="Type"><Select value={d.kind} onChange={(v) => setD({ ...d, kind: v })} options={['Sketch / drawing', 'Calculation sheet', 'Bar bending schedule', 'Site photo']} /></Field>
      <Field label="Related entry / chainage"><Select value={d.ref} onChange={(v) => setD({ ...d, ref: v })} options={[['', 'Whole work'], ...p.exec.meas.slice(-12).map((m) => [lineLabel(m) + ' · ' + m.ref, lineLabel(m).slice(0, 50) + ' · ' + m.ref])]} /></Field>
      <Field label="File"><Inp type="file" onChange={(e) => setD({ ...d, name: e.target.files[0] ? e.target.files[0].name : '' })} /></Field>
      <Btn className="btn" disabled={!d.name} onClick={() => { updW((x) => { x.exec.drawings = [...(x.exec.drawings || []), { id: uid(), ...d, ref: d.ref || 'Whole work', at: now() }]; }); toast('Attached to the right-side page'); }}>Attach</Btn>
    </div>
  );
}
