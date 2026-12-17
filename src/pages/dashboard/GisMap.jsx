// GIS Map: all works of HMWSSB on one real map, coloured by stage.
// Base map: OpenStreetMap / Esri satellite (needs internet). In production: HMWSSB GIS map service and layers.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Kpi, StatusTag } from '../../components/common.jsx';
import { useRealMap, useLayer, L, dotIcon } from '../../components/RealMap.jsx';
import { routeOf, routeLen, localityOf, HYD_CENTER, sampleLayers, thematicLayers, LOCALITIES } from '../../lib/geo.js';
import { totalOf } from '../../lib/estimate.js';
import { progressOf } from '../../components/ExecCommon.jsx';
import { amt, inr } from '../../lib/format.js';
import { statusOf } from '../../lib/workflow.js';
import { Block, Btn, H1, H2, Inp, P, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

// Map stages (colour, label)
const STAGES = [
  ['prop', 'Proposal / under approval', '#f59e0b'],
  ['sanc', 'Sanctioned · tendering', '#7c3aed'],
  ['exec', 'Under execution', '#0f68c9'],
  ['done', 'Completed', '#16a34a'],
];
const stageOf = (p) => (p.exec && p.exec.closed ? 'done' : p.step >= 15 ? 'exec' : p.step >= 9 ? 'sanc' : 'prop');
const colOf = (k) => STAGES.find((s) => s[0] === k)[2];

const LAYERS = [
  ['repairs', 'Repeat repairs (frequency)', '#e4572e'],
  ['pollution', 'Water pollution hotspots', '#0891b2'],
  ['overflow', 'Sewage overflows', '#7c2d12'],
  ['manholes', 'Manhole reconstruction / raising / covers', '#334155'],
  ['materials', 'Stores materials installed (unique ID, PO)', '#16a34a'],
  ['traffic', 'High-traffic zones', '#9333ea'],
  ['risk', 'Pipeline failure risk (AI)', '#dc2626'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Search box on the map (like the Google Maps search box).
// It finds: localities and works of HMWSSB (instant), and any place / road / landmark (OpenStreetMap search, needs internet).
function MapSearch({ works, onWork, onPlace, onClear }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState([]);
  const [busy, setBusy] = useState(false);
  const wrap = useRef(null);

  // stop clicks, double-clicks and mouse-wheel on the search box from moving the map below it
  useEffect(() => {
    if (wrap.current) {
      L.DomEvent.disableClickPropagation(wrap.current);
      L.DomEvent.disableScrollPropagation(wrap.current);
    }
  }, []);

  // close the list when you click outside the search box
  useEffect(() => {
    const h = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, []);

  const term = q.trim().toLowerCase();

  // quick matches inside the system: localities and works
  const local = useMemo(() => {
    if (term.length < 2) return { places: [], works: [] };
    const places = Object.entries(LOCALITIES).filter(([name]) => name.toLowerCase().includes(term)).slice(0, 4).map(([name, c]) => ({ name, ll: c }));
    const ws = works.filter((w) => w.p.id.toLowerCase().includes(term) || w.p.name.toLowerCase().includes(term) || String(localityOf(w.p)).toLowerCase().includes(term)).slice(0, 5);
    return { places, works: ws };
  }, [term, works]);

  // place search on OpenStreetMap (Nominatim), after the user stops typing for a moment
  useEffect(() => {
    if (term.length < 3) { setRemote([]); setBusy(false); return undefined; }
    const ctl = new AbortController();
    setBusy(true);
    const timer = setTimeout(() => {
      const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&viewbox=78.2,17.7,78.7,17.2&bounded=0&q=' + encodeURIComponent(q.trim());
      fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => { setRemote(Array.isArray(rows) ? rows : []); setBusy(false); })
        .catch((e) => { if (e.name !== 'AbortError') { setRemote([]); setBusy(false); } });
    }, 450);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = [
    ...local.works.map((w) => ({ key: 'w' + w.p.id, icon: '📋', title: w.p.id, sub: w.p.name, run: () => { setQ(w.p.id); onWork(w); } })),
    ...local.places.map((x) => ({ key: 'l' + x.name, icon: '📍', title: x.name, sub: 'Locality', run: () => { setQ(x.name); onPlace({ ll: x.ll, label: x.name, zoom: 16 }); } })),
    ...remote.map((r) => {
      const parts = String(r.display_name || '').split(',');
      const title = parts[0] || r.display_name;
      return { key: 'r' + r.place_id, icon: '🔎', title, sub: parts.slice(1, 4).join(',').trim(), run: () => { setQ(title); onPlace({ ll: [parseFloat(r.lat), parseFloat(r.lon)], label: r.display_name, zoom: 17 }); } };
    }),
  ];

  const choose = (it) => { it.run(); setOpen(false); };
  const clear = () => { setQ(''); setRemote([]); setOpen(false); onClear(); };

  return (
    <div ref={wrap} style={{ position: 'absolute', top: 10, left: 54, zIndex: 1100, width: 'min(380px, calc(100% - 140px))' }}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (items[0]) choose(items[0]); }}
        style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 24, boxShadow: '0 2px 8px rgba(0,0,0,.3)', padding: '0 6px 0 14px', height: 42 }}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5f6368" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
        <input type="text" value={q} placeholder="Search places, roads or works" aria-label="Search location on the map"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
          style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: '#202124', fontSize: 14, padding: '0 10px', height: '100%', minWidth: 0 }} />
        {q && <button type="button" onClick={clear} aria-label="Clear search" title="Clear"
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 20, lineHeight: 1, color: '#5f6368', width: 30, height: 30, borderRadius: 15 }}>×</button>}
      </form>
      {open && term.length >= 2 && (
        <div role="listbox" style={{ background: '#fff', color: '#202124', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,.3)', marginTop: 6, maxHeight: 320, overflow: 'auto' }}>
          {items.map((it) => (
            <div key={it.key} role="option" tabIndex={0} onClick={() => choose(it)} onKeyDown={(e) => { if (e.key === 'Enter') choose(it); }}
              style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 14px', cursor: 'pointer', borderBottom: '1px solid #eee' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f3f4'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
              <span aria-hidden="true">{it.icon}</span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</span>
                {it.sub && <span style={{ display: 'block', fontSize: 12, color: '#5f6368', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.sub}</span>}
              </span>
            </div>
          ))}
          {!items.length && <div style={{ padding: '10px 14px', fontSize: 13, color: '#5f6368' }}>{busy ? 'Searching…' : 'No place found. Try another name.'}</div>}
          {!!items.length && busy && <div style={{ padding: '6px 14px', fontSize: 12, color: '#5f6368' }}>Searching more places…</div>}
        </div>
      )}
    </div>
  );
}

// Cost analysis of works at section and docket level (tender 2.1.2.1)
function CostAnalysis({ works, by, setBy }) {
  const { setDrill } = useStore();
  // docket = the MCC complaint docket of the work (or a departmental docket for non-MCC works)
  const docket = (p) => (p.docket || (/^MCC\//.test(p.mcc || '') ? p.mcc.split(' ')[0].replace(/\d{2}$/, p.id.slice(-2)) : 'DKT/' + p.id.slice(-4)));
  const key = (p) => (by === 'section' ? p.section || '—' : docket(p));
  const m = new Map();
  works.forEach((w) => { const k = key(w.p); const x = m.get(k) || { n: 0, v: 0, len: 0, ws: [] }; x.n++; x.v += totalOf(w.p); x.len += w.len; x.ws.push(w); m.set(k, x); });
  const show = (k, x) => setDrill({
    title: 'Cost analysis – ' + k, sub: 'Works in this ' + (by === 'section' ? 'section' : 'docket') + '. Click a work to open it.',
    cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Stage' }, { h: 'Length (m)', n: true }, { h: 'Estimate value', n: true }, { h: 'Cost per metre (₹)', n: true }],
    rows: x.ws.map((w) => ({ c: [w.p.id, w.p.name, statusOf(w.p), inr(w.len, 0), amt(totalOf(w.p)), w.len ? inr(totalOf(w.p) / w.len, 0) : '—'], open: { v: 'workflow', sel: w.p.id } })),
  });
  const rows = [...m.entries()].sort((a, b) => b[1].v - a[1].v);
  return (
    <Block className="card" style={{ marginTop: 12 }}>
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H2 style={{ margin: 0 }}>Cost analysis of works</H2>
        <div className="seg">{[['section', 'By section'], ['docket', 'By docket (MCC)']].map(([k, t]) => <Btn key={k} className={by === k ? 'on' : ''} onClick={() => setBy(k)}>{t}</Btn>)}</div>
      </Block>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>{by === 'section' ? 'Section' : 'Docket'}</Th><Th className="n">Works</Th><Th className="n">Length on map (m)</Th><Th className="n">Estimate value</Th><Th className="n">Cost per metre (₹)</Th></Tr></THead>
        <TBody>{rows.map(([k, x]) => <Tr key={k} className="click" onClick={() => show(k, x)}><Td>{k}</Td><Td className="n">{x.n}</Td><Td className="n">{inr(x.len, 0)}</Td><Td className="n">{amt(x.v)}</Td><Td className="n">{x.len ? inr(x.v / x.len, 0) : '—'}</Td></Tr>)}</TBody>
      </Tbl></div>
    </Block>
  );
}

export default function GisMap({ go }) {
  const { S, update } = useStore();
  const [show, setShow] = useState({ prop: true, sanc: true, exec: true, done: true });
  const [sel, setSel] = useState(null);
  // thematic layers of tender 2.1.2.1 and the predictive risk view of 2.6 (10)
  const [lay, setLay] = useState({ repairs: true, pollution: false, overflow: false, manholes: false, materials: false, traffic: false, risk: false });
  const [costBy, setCostBy] = useState('section');
  // place found with the search box (red pin on the map)
  const [pin, setPin] = useState(null);
  const [box, map] = useRealMap(HYD_CENTER, 13);

  const works = useMemo(() => S.proposals.filter((p) => !p.sample && !p.rejected).map((p) => {
    const route = routeOf(p);
    return { p, route, stage: stageOf(p), len: routeLen(route) };
  }), [S.proposals]);
  const visible = works.filter((w) => show[w.stage]);
  const cur = works.find((w) => w.p.id === sel);

  // works: route lines + start markers, click to select
  useLayer(map, (g) => {
    visible.forEach((w) => {
      const c = colOf(w.stage); const on = w.p.id === sel;
      const line = L.polyline(w.route, { color: c, weight: on ? 9 : 6, opacity: on ? 1 : 0.85, lineCap: 'round' }).addTo(g);
      const mk = L.marker(w.route[0], { icon: dotIcon(c, on ? 18 : 14), title: w.p.id }).addTo(g);
      const tip = `<b>${w.p.id}</b><br>${w.p.name.replace(/</g, '&lt;')}`;
      [line, mk].forEach((x) => { x.bindTooltip(tip, { sticky: true }); x.on('click', () => setSel(w.p.id)); });
    });
  }, [JSON.stringify(visible.map((w) => w.p.id)), sel]);

  // sample layers per locality
  useLayer(map, (g) => {
    Object.entries(LOCALITIES).forEach(([name, c]) => {
      const base = sampleLayers(c); const t = thematicLayers(name, c);
      const pinAt = (ll, col, tip, size = 12) => L.marker(ll, { icon: dotIcon(col, size) }).bindTooltip(tip).addTo(g);
      if (S.assets) base.network.forEach((n) => L.polyline(n.pts, { color: '#475569', weight: 3, dashArray: '8 6' }).bindTooltip(n.name + ' · ' + name).addTo(g));
      if (lay.risk) t.risk.forEach((r) => L.circle(r.ll, { radius: 170, color: r.score > 0.7 ? '#dc2626' : r.score > 0.5 ? '#f59e0b' : '#16a34a', weight: 1, fillOpacity: 0.22 }).bindTooltip(`Failure risk ${Math.round(r.score * 100)}% · ${name}`).addTo(g));
      if (lay.traffic) t.traffic.forEach((z) => L.circle(z.c, { radius: z.r, color: '#9333ea', weight: 1, dashArray: '4 4', fillOpacity: 0.08 }).bindTooltip('High-traffic zone · ' + name).addTo(g));
      if (lay.repairs) t.repairs.forEach((x) => { L.circle(x.ll, { radius: 30 + x.n * 12, color: '#e4572e', weight: 0, fillOpacity: 0.3 }).addTo(g); pinAt(x.ll, '#e4572e', `${x.what} · ${x.n} repairs at this spot in 12 months · ${name}`); });
      if (lay.pollution) t.pollution.forEach((x) => pinAt(x.ll, '#0891b2', `Water pollution hotspot · ${x.what} · ${x.n} complaints · ${name}`, 14));
      if (lay.overflow) t.overflow.forEach((x) => pinAt(x.ll, '#7c2d12', `Sewage overflow hotspot · ${x.what} · ${x.n} events · ${name}`, 14));
      if (lay.manholes) t.manholes.forEach((x) => pinAt(x.ll, '#334155', `${x.id} · ${x.what} · ${name}`));
      if (lay.materials) t.materials.forEach((x) => pinAt(x.ll, '#16a34a', `${x.id} · ${x.what} · ${x.po} · installed ${x.on} · ${name}`));
    });
  }, [S.assets, JSON.stringify(lay)]);

  // the place found with the search box
  useLayer(map, (g) => {
    if (!pin) return;
    L.marker(pin.ll, { icon: dotIcon('#ea4335', 22), title: pin.label, zIndexOffset: 1000 }).bindPopup('<b>' + esc(pin.label) + '</b>').addTo(g).openPopup();
  }, [pin ? pin.ll.join(',') + pin.label : '']);

  const zoomTo = (w) => { setSel(w.p.id); if (map) map.fitBounds(L.latLngBounds(w.route), { padding: [60, 60], maxZoom: 17 }); };
  const zoomAll = () => { if (map && visible.length) map.fitBounds(L.latLngBounds(visible.flatMap((w) => w.route)), { padding: [30, 30] }); };
  const openProposal = (p) => { update((s) => { s.sel = p.id; }); go('workflow'); };
  const openMBook = (p) => { update((s) => { s.execSel = p.id; }); go('embook'); };

  // search box actions
  const searchWork = (w) => {
    // make sure the stage of this work is visible on the map, then zoom to it
    setShow((s) => (s[w.stage] ? s : { ...s, [w.stage]: true }));
    setPin(null);
    zoomTo(w);
  };
  const searchPlace = (pl) => { setPin(pl); if (map) map.flyTo(pl.ll, pl.zoom || 16); };

  const count = (k) => works.filter((w) => w.stage === k).length;
  return (
    <>
      <H1>GIS Map – All Works</H1>
      <P className="sub">Every proposal and work of HMWSSB on the map, coloured by stage. Use the search box on the map to find a place or a work. Click a line to see the work; use the layer button (top right of the map) for street or satellite view.</P>
      <div className="kpis">
        {STAGES.map(([k, label], i) => (
          <Kpi key={k} k={'k' + [4, 3, 1, 2][i]} icon={['doc', 'shield', 'pipe', 'inbox'][i]} label={label} value={count(k)}
            small={inr(works.filter((w) => w.stage === k).reduce((s, w) => s + w.len, 0), 0) + ' m on map'}
            onClick={() => setShow({ prop: false, sanc: false, exec: false, done: false, [k]: true })} />
        ))}
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,2.2fr) minmax(0,1fr)' }}>
        <Section>
          {/* map with the search box inside (top left) */}
          <div style={{ position: 'relative' }}>
            <div ref={box} className="rmap big" role="application" aria-label="Map of all works in Hyderabad" />
            <MapSearch works={works} onWork={searchWork} onPlace={searchPlace} onClear={() => setPin(null)} />
          </div>

          {/* check boxes: now below the map */}
          <Block className="row" style={{ marginTop: 10, marginBottom: 8 }}>
            {STAGES.map(([k, label, c]) => (
              <label key={k} className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Inp type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} />
                <span style={{ width: 22, height: 5, borderRadius: 3, background: c, display: 'inline-block' }} />{label}
              </label>
            ))}
            <Btn className="btn sm" onClick={() => setShow({ prop: true, sanc: true, exec: true, done: true })}>Show all</Btn>
            <Btn className="btn sm" onClick={zoomAll}>Zoom to works</Btn>
          </Block>
          <Block className="row" style={{ marginBottom: 8, gap: 12 }}>
            {LAYERS.map(([k, t, c]) => (
              <label key={k} className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Inp type="checkbox" checked={!!lay[k]} onChange={(e) => setLay({ ...lay, [k]: e.target.checked })} />
                <span style={{ width: 10, height: 10, borderRadius: 5, background: c, display: 'inline-block' }} />{t}
              </label>
            ))}
            <label className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Inp type="checkbox" checked={!!S.assets} onChange={(e) => { const v = e.target.checked; update((s) => { s.assets = v; }); }} /><span style={{ width: 16, height: 0, borderTop: '3px dashed #475569', display: 'inline-block' }} />Existing network</label>
          </Block>
          {lay.risk && <Block className="note i" style={{ marginBottom: 8 }}>Pipeline failure risk (predictive analytics – sample model): risk score from pipe age and material, repeat-repair frequency and pressure zone. Red &gt; 70%, amber 50–70%, green &lt; 50%. The production model is trained on HMWSSB GIS and MCC complaint history.</Block>}

          <P className="small">Real map of Hyderabad (needs internet). Place search uses OpenStreetMap. Work routes are sample positions in the named localities; hotspots, stores materials, risk and existing network are sample layers. In the system all of these come from the HMWSSB GIS, MCC and Stores (IMS).</P>
          <CostAnalysis works={works} by={costBy} setBy={setCostBy} />
        </Section>
        <Section className="card">
          {cur ? (
            <>
              <H2>{cur.p.id}</H2>
              <P style={{ marginTop: 0 }}><b>{cur.p.name}</b></P>
              <Tbl><TBody>
                <Tr><Td>Stage</Td><Td><Tag className="tag" style={{ background: colOf(cur.stage) + '22', color: colOf(cur.stage) }}>{STAGES.find((s) => s[0] === cur.stage)[1]}</Tag></Td></Tr>
                <Tr><Td>Status</Td><Td><StatusTag p={cur.p} /></Td></Tr>
                <Tr><Td>Head</Td><Td>{cur.p.head}</Td></Tr>
                <Tr><Td>Locality</Td><Td>{localityOf(cur.p)} · {cur.p.section}</Td></Tr>
                <Tr><Td>Estimate</Td><Td className="n">{amt(totalOf(cur.p))}</Td></Tr>
                <Tr><Td>Length on map</Td><Td className="n">{inr(cur.len, 0)} m</Td></Tr>
                {cur.p.exec && <Tr><Td>Physical progress</Td><Td className="n">{progressOf(cur.p)}%</Td></Tr>}
              </TBody></Tbl>
              <Block className="row" style={{ marginTop: 12 }}>
                <Btn className="btn p" onClick={() => openProposal(cur.p)}>Open proposal</Btn>
                {cur.p.exec && <Btn className="btn" onClick={() => openMBook(cur.p)}>Open e-MBook</Btn>}
                <Btn className="btn" onClick={() => zoomTo(cur)}>Zoom to work</Btn>
              </Block>
            </>
          ) : (
            <>
              <H2>Works on the map</H2>
              <P className="small" style={{ marginTop: 0 }}>Click a line on the map, or a work below.</P>
            </>
          )}
          <div className="scroll" style={{ maxHeight: 360, overflow: 'auto', marginTop: 10 }}>
            <Tbl><TBody>{visible.map((w) => (
              <Tr key={w.p.id} className="rowlink" tabIndex={0} onClick={() => zoomTo(w)} onKeyDown={(e) => { if (e.key === 'Enter') zoomTo(w); }} style={w.p.id === sel ? { background: 'var(--soft)' } : null}>
                <Td><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: colOf(w.stage), marginRight: 6 }} />{w.p.id}<div className="small">{localityOf(w.p)}</div></Td>
                <Td className="small">{w.p.name.slice(0, 60)}{w.p.name.length > 60 ? '…' : ''}</Td>
              </Tr>))}</TBody></Tbl>
          </div>
        </Section>
      </div>
    </>
  );
}