// GIS location on a real map: draw the pipeline, place valves / manholes / reservoirs / pump houses,
// push the length into the estimate.
// Base map: OpenStreetMap / Esri satellite (needs internet). In production this is the HMWSSB GIS map service.
// Drawing: pick a tool, click on the map to add points; drag a point to move it; right-click a point to
// remove it; double-click (or "Finish drawing") to stop drawing. Undo (or Ctrl + Z) reverses the last map change of any kind.
 
import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Field, Select, SizeSelect } from '../../components/common.jsx';
import { useRealMap, useLayer, L, dotIcon, valveIcon, mhIcon } from '../../components/RealMap.jsx';
import { PIPES } from '../../lib/constants.js';
import { ITEMS, gisLen, buildPipeline, totalOf } from '../../lib/estimate.js';
import { LOCALITIES, centerOf, localityOf, isLL, sampleLayers, distM } from '../../lib/geo.js';
import { inr, amt } from '../../lib/format.js';
import { Block, Btn, H2, H3, Inp, P, Section, TBody, Tbl, Td, Tr } from '../../components/ui/index.jsx';
 
const round6 = (v) => Math.round(v * 1e6) / 1e6;
 
// square markers with a letter, for reservoirs and pump houses
const boxIcon = (bg, letter) => L.divIcon({
  className: 'rm-dot', iconSize: [20, 20], iconAnchor: [10, 10],
  html: `<span style="display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:4px;background:${bg};color:#fff;font:700 11px/1 sans-serif;border:2px solid #fff;box-shadow:0 1px 4px #0006">${letter}</span>`,
});
const resIcon = boxIcon('#0891b2', 'R');
const phIcon = boxIcon('#7c3aed', 'P');
 
// the drawing tools: [key, button text, hint shown on the map]
const TOOLS = [
  ['pan', 'Move map', 'Drag to move the map. Choose a drawing tool to draw.'],
  ['line', 'Draw pipeline', 'Click along the road to draw the pipeline. Drag a point to move it, right-click a point to remove it, double-click to finish.'],
  ['valve', 'Place valve', 'Click on the map to place a valve. Drag to move it; right-click it or press Undo to remove.'],
  ['mh', 'Place manhole', 'Click on the map to place a manhole. Drag to move it; right-click it or press Undo to remove.'],
  ['res', 'Place reservoir', 'Click on the map to place a reservoir. Drag to move it; right-click it or press Undo to remove.'],
  ['ph', 'Place pump house', 'Click on the map to place a pump house. Drag to move it; right-click it or press Undo to remove.'],
];
const ASSET = {
  valve: { name: 'Valve', icon: valveIcon },
  mh: { name: 'Manhole', icon: mhIcon },
  res: { name: 'Reservoir', icon: resIcon },
  ph: { name: 'Pump house', icon: phIcon },
};
 
export default function GisLocation({ p, upd, ro }) {
  const { S, update, toast, setDrill } = useStore();
  const [tool, setTool] = useState(ro ? 'pan' : 'line');
  const [mat, setMat] = useState('di_k7');
  const [dia, setDia] = useState('150');
  const center = centerOf(p);
  const [box, map] = useRealMap(center, 16);
 
const [query, setQuery] = useState('');
const [searchPoint, setSearchPoint] = useState(null);

const searchMap = (event) => {
  event.preventDefault();

  const value = query.trim();

  if (!map || !value) return;

  const term = value.toLowerCase();
  const names = Object.entries(LOCALITIES);

  const locality =
    names.find(([name]) => name.toLowerCase() === term) ||
    names.find(([name]) => name.toLowerCase().includes(term));

  let point;

  if (locality) {
    point = locality[1];
  } else {
    const parts = value.split(/\s*,\s*|\s+/);

    if (
      parts.length !== 2 ||
      !parts.every((part) =>
        /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(part)
      )
    ) {
      toast('Enter a known locality or latitude, longitude');
      return;
    }

    point = parts.map(Number);
  }

  if (!isLL(point)) {
    toast('Enter valid coordinates within India, latitude first');
    return;
  }

  map.setView(point, 17, { animate: false });
  setSearchPoint(point);
};

// Temporary marker to indicate the searched location.
// It will not be added to the pipeline or estimate.

useLayer(map, (g) => {
  if (!searchPoint) return;

  L.circleMarker(searchPoint, {
    radius: 8,
    color: '#111827',
    weight: 3,
    fillColor: '#ffffff',
    fillOpacity: 1,
    interactive: false,
  }).addTo(g);
}, [searchPoint]);

  const pts = (p.gis.pts || []).filter(isLL);
  const assets = (p.gis.assets || []).filter((a) => a.ll && isLL(a.ll));
  const len = gisLen(pts);
  const lay = sampleLayers(center);
 
  // Undo history: a copy of the map (route + markers) is kept before every change on this page,
  // so Undo reverses the last action of any kind - a pipeline point, a valve / manhole / reservoir /
  // pump house, a drag, a right-click removal or Clear. Kept for this visit of the page only.
  const hist = useRef([]);
  const [, setHistN] = useState(0);
  const change = (fn) => {
    hist.current.push(JSON.stringify({ pts: p.gis.pts || [], assets: p.gis.assets || [] }));
    if (hist.current.length > 100) hist.current.shift();
    setHistN(hist.current.length);
    upd(fn);
  };
  const undo = () => {
    if (hist.current.length) {
      const prev = JSON.parse(hist.current.pop());
      setHistN(hist.current.length);
      upd((d) => { d.gis = prev; });
      return;
    }
    // nothing recorded on this visit (e.g. the map was drawn earlier): remove the last item of the kind
    // being drawn - a marker with a marker tool, otherwise the last pipeline point
    upd((d) => {
      d.gis.pts = (d.gis.pts || []).filter(isLL);
      d.gis.assets = (d.gis.assets || []).filter((a) => a.ll && isLL(a.ll));
      if (tool !== 'line' && tool !== 'pan' && d.gis.assets.some((a) => a.k === tool)) {
        const i = d.gis.assets.map((a) => a.k).lastIndexOf(tool); d.gis.assets.splice(i, 1);
      } else if (tool !== 'line' && d.gis.assets.length) d.gis.assets.pop();
      else d.gis.pts.pop();
    });
  };

  // the latest values for the map event handlers
  const live = useRef({});
  live.current = { tool, pts, ro, upd: change };
 
  // map clicks: add a pipeline point or a point asset; double-click finishes the line
  useEffect(() => {
    if (!map) return undefined;
    const onClick = (e) => {
      const { tool: t, pts: cur, ro: r, upd: u } = live.current;
      if (r) { toast('This estimate is read-only for you'); return; }
      if (t === 'pan') return;
      const ll = [round6(e.latlng.lat), round6(e.latlng.lng)];
      // the two clicks of a double-click land on the same spot: add the point once
      if (t === 'line' && cur.length && distM(cur[cur.length - 1], ll) < 1) return;
      u((d) => {
        d.gis.pts = (d.gis.pts || []).filter(isLL);
        d.gis.assets = (d.gis.assets || []).filter((a) => a.ll && isLL(a.ll));
        if (t === 'line') d.gis.pts.push(ll); else d.gis.assets.push({ k: t, ll });
      });
    };
    const onDbl = () => { if (live.current.tool === 'line' && !live.current.ro) setTool('pan'); };
    map.on('click', onClick);
    map.on('dblclick', onDbl);
    return () => { map.off('click', onClick); map.off('dblclick', onDbl); };
  }, [map]); // eslint-disable-line react-hooks/exhaustive-deps
 
  // Ctrl + Z (Cmd + Z) undoes the last map change, unless the user is typing in a field
  const undoRef = useRef(undo); undoRef.current = undo;
  useEffect(() => {
    if (ro) return undefined;
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
      e.preventDefault(); undoRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ro]);

  // while drawing: crosshair cursor, no double-click zoom, and a dashed guide line from the last point to the mouse
  useEffect(() => {
    if (!map) return undefined;
    const drawing = !ro && tool !== 'pan';
    map.getContainer().style.cursor = drawing ? 'crosshair' : '';
    if (drawing) map.doubleClickZoom.disable(); else map.doubleClickZoom.enable();
    if (ro || tool !== 'line') return undefined;
    const guide = L.polyline([], { color: '#0b4fa8', weight: 3, dashArray: '6 6', opacity: 0.8, interactive: false }).addTo(map);
    const move = (e) => { const c = live.current.pts; guide.setLatLngs(c.length ? [c[c.length - 1], e.latlng] : []); };
    const out = () => guide.setLatLngs([]);
    map.on('mousemove', move);
    map.on('mouseout', out);
    return () => { map.off('mousemove', move); map.off('mouseout', out); guide.remove(); };
  }, [map, tool, ro]);
 
  // optional layers
  useLayer(map, (g) => {
    if (S.traffic) lay.traffic.forEach((t) => L.circle(t.c, { radius: t.r, color: '#f97316', weight: 1, fillColor: '#f97316', fillOpacity: 0.18, interactive: false }).addTo(g).bindTooltip('High-traffic zone'));
    if (S.assets) lay.network.forEach((n) => L.polyline(n.pts, { color: '#475569', weight: 4, dashArray: '8 6', interactive: false }).addTo(g).bindTooltip(n.name, { permanent: false }));
    if (S.hot) lay.hotspots.forEach((h) => { L.circle(h, { radius: 45, color: '#e4572e', weight: 0, fillOpacity: 0.25, interactive: false }).addTo(g); L.marker(h, { icon: dotIcon('#e4572e', 12), interactive: false }).addTo(g); });
  }, [S.traffic, S.assets, S.hot, localityOf(p)]);
 
  // the drawn pipeline and point assets (points can be dragged or removed unless read-only)
  useLayer(map, (g) => {
    const edit = !ro;
    const setLL = (e) => { const q = e.target.getLatLng(); return [round6(q.lat), round6(q.lng)]; };
    if (pts.length > 1) L.polyline(pts, { color: '#0b4fa8', weight: 6, opacity: 0.9, lineCap: 'round', interactive: false }).addTo(g);
    pts.forEach((q, i) => {
      const m = L.marker(q, { icon: dotIcon(i ? '#1a73e8' : '#0b3d91', i ? 12 : 16), draggable: edit, interactive: edit, bubblingMouseEvents: false, title: edit ? 'Drag to move, right-click to remove' : '' }).addTo(g);
      if (i === pts.length - 1 && pts.length > 1) m.bindTooltip(inr(len, 0) + ' m', { permanent: true, direction: 'right', offset: [8, 0] });
      if (!edit) return;
      m.on('dragend', (e) => { const ll = setLL(e); change((d) => { d.gis.pts = (d.gis.pts || []).filter(isLL); if (d.gis.pts[i]) d.gis.pts[i] = ll; }); });
      m.on('contextmenu', (e) => { L.DomEvent.preventDefault(e.originalEvent); change((d) => { d.gis.pts = (d.gis.pts || []).filter(isLL); d.gis.pts.splice(i, 1); }); });
    });
    assets.forEach((a, i) => {
      const t = ASSET[a.k] || ASSET.mh;
      const m = L.marker(a.ll, { icon: t.icon, draggable: edit, interactive: true, bubblingMouseEvents: false, title: t.name + (edit ? ' – drag to move, right-click to remove' : '') }).addTo(g);
      if (!edit) return;
      m.on('dragend', (e) => { const ll = setLL(e); change((d) => { d.gis.assets = (d.gis.assets || []).filter((x) => x.ll && isLL(x.ll)); if (d.gis.assets[i]) d.gis.assets[i].ll = ll; }); });
      m.on('contextmenu', (e) => { L.DomEvent.preventDefault(e.originalEvent); change((d) => { d.gis.assets = (d.gis.assets || []).filter((x) => x.ll && isLL(x.ll)); d.gis.assets.splice(i, 1); }); });
    });
  }, [JSON.stringify(pts), JSON.stringify(assets), ro]);
 
  const fit = () => {
    const all = [...pts, ...assets.map((a) => a.ll)];
    if (map && all.length > 1) map.fitBounds(L.latLngBounds(all), { padding: [40, 40] });
    else if (map && all.length === 1) map.setView(all[0], 17);
    else if (map) map.setView(center, 16);
  };
 
  const addToEstimate = () => {
    const Lm = Math.round(len);
    const lines = buildPipeline({ mat, dia, len: Lm, bt: 10, cc: 10, wbm: 0, rock: 8 });
    // the route is drawn, so the GIS step is complete: unlock and open the Detailed estimate
    upd((d, s) => { d.lines.push(...lines); d.reached = Math.max(d.reached || 0, 2); s.estStep = 2; });
    window.scrollTo(0, 0);
    toast(lines.length + ' items added for ' + Lm + ' m of ' + dia + ' mm');
  };
 
  const hint = ro ? 'View only – only the Manager (Level 1) draws on the map.' : (TOOLS.find((x) => x[0] === tool) || TOOLS[0])[2];
  const count = (k) => assets.filter((a) => a.k === k).length;
 
  return (
    <div className="grid gis-estimate-grid">
      <Section>
        {!ro && (
          <Block className="row" style={{ marginBottom: 8 }}>
            <div className="seg" role="group" aria-label="Drawing tools">
              {TOOLS.map(([k, t]) => <Btn key={k} type="button" className={tool === k ? 'on' : ''} aria-pressed={tool === k} onClick={() => setTool(k)}>{t}</Btn>)}
            </div>
            {tool === 'line' && pts.length > 1 && <Btn type="button" className="btn sm p" onClick={() => setTool('pan')}>Finish drawing</Btn>}
            <Btn type="button" className="btn sm" disabled={!hist.current.length && !pts.length && !assets.length} onClick={undo} title="Undo the last change on the map: a pipeline point, a valve, manhole, reservoir or pump house, a move, a removal or Clear (Ctrl + Z)">Undo</Btn>
            <Btn type="button" className="btn sm" disabled={!pts.length && !assets.length} onClick={() => change((d) => { d.gis = { pts: [], assets: [] }; })} title="Remove the whole route and all markers (Undo brings them back)">Clear</Btn>
          </Block>
        )}
        <Block className="row" style={{ marginBottom: 8 }}>
          <Btn type="button" className="btn sm" onClick={fit}>Zoom to route</Btn>
          <label className="small"><Inp type="checkbox" checked={!!S.hot} onChange={(e) => { const v = e.target.checked; update((s) => { s.hot = v; }); }} /> Repeat-repair hotspots</label>
          <label className="small"><Inp type="checkbox" checked={!!S.traffic} onChange={(e) => { const v = e.target.checked; update((s) => { s.traffic = v; }); }} /> High-traffic zones</label>
          <label className="small"><Inp type="checkbox" checked={!!S.assets} onChange={(e) => { const v = e.target.checked; update((s) => { s.assets = v; }); }} /> Existing network</label>
        </Block>
<div
  style={{
    position: 'relative',
    isolation: 'isolate',
  }}
>
  {/* Existing GIS map */}

  <div
    ref={box}
    className="rmap"
    role="application"
    aria-label={'Map of ' + localityOf(p)}
  />

  {/* Search bar inside the map */}

  <form
    role="search"
    aria-label="Search GIS map"
    onSubmit={searchMap}
    style={{
      position: 'absolute',
      zIndex: 1000,
      top: 10,
      left: 58,
      right: 58,
      maxWidth: 365,
      height: 40,
      display: 'flex',
      alignItems: 'center',
      background: '#ffffff',
      border: '1px solid #d8e0e8',
      borderRadius: 24,
      boxShadow: '0 2px 8px #0003',
      padding: '0 10px',
    }}
  >
    {/* Search icon */}

    <button
      type="submit"
      title="Find on map"
      aria-label="Find on map"
      disabled={!query.trim() || !map}
      style={{
        display: 'grid',
        placeItems: 'center',
        flex: '0 0 28px',
        height: 30,
        border: 0,
        borderRadius: 16,
        background: 'transparent',
        color: '#475569',
        cursor: 'pointer',
      }}
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M16 16l5 5" />
      </svg>
    </button>

    {/* Search input */}

    <input
      type="search"
      aria-label="Locality or latitude, longitude"
      list="gis-localities"
      value={query}
      onChange={(event) => {
        setQuery(event.target.value);
        setSearchPoint(null);
      }}
      placeholder="Search places or lat, long"
      autoComplete="off"
      style={{
        flex: '1 1 0',
        minWidth: 0,
        width: '100%',
        height: 32,
        margin: 0,
        padding: '0 4px',
        border: 0,
        borderRadius: 16,
        background: 'transparent',
        fontSize: 13,
      }}
    />

    {/* Locality suggestions */}

    <datalist id="gis-localities">
      {Object.keys(LOCALITIES).map((name) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  </form>

  {/* Drawing instruction message */}

  <div
    role="status"
    style={{
      position: 'absolute',
      left: 58,
      right: 58,
      top: 60,
      zIndex: 999,
      pointerEvents: 'none',
      textAlign: 'center',
    }}
  >
    <span
      style={{
        display: 'inline-block',
        background: '#0b3d91e6',
        color: '#ffffff',
        borderRadius: 8,
        padding: '6px 12px',
        fontSize: 13,
        boxShadow: '0 2px 8px #0004',
      }}
    >
      {hint}
    </span>
  </div>
</div>
        <P className="small">Real map of {localityOf(p)}, Hyderabad (OpenStreetMap / satellite – switch at top right; needs internet). Hotspots, traffic zones and existing network are sample layers; in the system they come from the HMWSSB GIS, and CDC records feasibility on the same layer.</P>
      </Section>
      <Section className="card">
        <H2>Mapped on GIS</H2>
        <div className="kpi k1" style={{ marginBottom: 10, minHeight: 0 }}><b>{inr(len, 0)} m</b><span>Proposed pipeline length</span></div>
        <Tbl><TBody>
          <Tr><Td>Points on the route</Td><Td className="n">{pts.length}</Td></Tr>
          <Tr><Td>Valves</Td><Td className="n">{count('valve')}</Td></Tr>
          <Tr><Td>Manholes</Td><Td className="n">{count('mh')}</Td></Tr>
          <Tr><Td>Reservoirs</Td><Td className="n">{count('res')}</Td></Tr>
          <Tr><Td>Pump houses</Td><Td className="n">{count('ph')}</Td></Tr>
          {pts.length > 0 && <Tr><Td>Start point</Td><Td className="n">{pts[0][0].toFixed(5)}, {pts[0][1].toFixed(5)}</Td></Tr>}
          {pts.length > 1 && <Tr><Td>End point</Td><Td className="n">{pts[pts.length - 1][0].toFixed(5)}, {pts[pts.length - 1][1].toFixed(5)}</Td></Tr>}
        </TBody></Tbl>
        <H3 style={{ marginTop: 14 }}>Add this stretch to the estimate</H3>
        <div className="grid g2">
          <Field label="Pipe"><Select id="gMat" value={mat} onChange={(v) => { setMat(v); setDia(ITEMS[v].s[Math.min(1, ITEMS[v].s.length - 1)].s); }} options={PIPES.map((x) => [x.id, x.label])} /></Field>
          <Field label={ITEMS[mat].sl}><SizeSelect id="gDia" item={mat} value={dia} onChange={setDia} /></Field>
        </div>
        <Btn className="btn p" style={{ marginTop: 10 }} data-act="gisAdd" disabled={ro || len < 1} onClick={addToEstimate}>Generate items for {inr(len, 0)} m</Btn>
        <P className="small">The length is measured on the real map. The route, valves and the layout plan are attached to the proposal automatically.</P>
        <H3 style={{ marginTop: 14 }}>Cost of works by section</H3>
        <Tbl><TBody>{Object.entries(S.proposals.filter((x) => !x.sample).reduce((m, x) => { m[x.section] = (m[x.section] || 0) + totalOf(x); return m; }, {})).map(([k, v]) => <Tr key={k} className="click" onClick={() => setDrill({ title: 'Works in ' + k, sub: 'Click a proposal to open it.', cols: [{ h: 'Proposal' }, { h: 'Name of work' }, { h: 'Estimate value', n: true }], rows: S.proposals.filter((x) => x.section === k).map((x) => ({ c: [x.id, x.name, amt(totalOf(x))], open: { v: 'workflow', sel: x.id } })) })}><Td>{k}</Td><Td className="n">{amt(v)}</Td></Tr>)}</TBody></Tbl>
        {S.hot && <Block className="note">Repeat repairs: 4 spots near this work had 3 or more repairs in 12 months (sample).</Block>}
      </Section>
    </div>
  );
}
 