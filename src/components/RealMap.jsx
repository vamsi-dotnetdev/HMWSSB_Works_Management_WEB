// Shared real map (Leaflet) with Street / Satellite base maps.
// Usage: const [box, map] = useRealMap(center, zoom);  <div ref={box} className="rmap" />
// `map` is the Leaflet map once created; draw on it in your own useEffect.

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BASEMAPS } from '../lib/geo.js';

export { L };

export function useRealMap(center, zoom = 15) {
  const box = useRef(null);
  const [map, setMap] = useState(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const m = L.map(box.current, { center, zoom, zoomControl: true, attributionControl: true });
    const layers = Object.fromEntries(Object.entries(BASEMAPS).map(([k, b]) => [k, L.tileLayer(b.url, { maxZoom: b.max, attribution: b.attr })]));
    layers.Street.addTo(m);
    L.control.layers(layers, null, { position: 'topright' }).addTo(m);
    L.control.scale({ metric: true, imperial: false }).addTo(m);
    setMap(m);
    // keep the map sized correctly when the sidebar opens / closes
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.stop(); m.remove(); setMap(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [box, map];
}

// A layer group that is cleared and redrawn whenever `deps` change
export function useLayer(map, draw, deps) {
  useEffect(() => {
    if (!map) return undefined;
    const g = L.layerGroup().addTo(map);
    draw(g);
    return () => { g.remove(); };
  }, [map, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
}

// Small round markers (no image files needed)
export const dotIcon = (color, size = 14, ring = '#fff') => L.divIcon({
  className: 'rm-dot', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
  html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid ${ring};box-shadow:0 1px 4px #0006"></span>`,
});
export const valveIcon = L.divIcon({ className: 'rm-dot', iconSize: [18, 18], iconAnchor: [9, 9], html: '<svg width="18" height="18" viewBox="-10 -8 20 16"><path d="M-9 -7 L9 7 L9 -7 L-9 7 Z" fill="#16a34a" stroke="#fff" stroke-width="1.5"/></svg>' });
export const mhIcon = dotIcon('#ffffff', 16, '#0b3d91');