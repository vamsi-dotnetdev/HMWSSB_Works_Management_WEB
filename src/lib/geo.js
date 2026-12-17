// Real-map helpers (latitude / longitude) for the GIS screens.
// Locality positions are approximate, for the demo. In production the HMWSSB GIS service supplies
// the network, assets and work locations.

// Approximate centres of the localities used in the sample proposals
export const LOCALITIES = {
  Uppal: [17.4005, 78.5600],
  Ramanthapur: [17.3959, 78.5248],
  Habsiguda: [17.4130, 78.5440],
  Nacharam: [17.4300, 78.5570],
  Tarnaka: [17.4277, 78.5381],
  Mallapur: [17.4410, 78.5720],
  Chintal: [17.5040, 78.4600],
  'Moula Ali': [17.4600, 78.5620],
  Sahebnagar: [17.3440, 78.5570],
  Kapra: [17.4800, 78.5680],
  Boduppal: [17.4140, 78.5800],
};
export const HYD_CENTER = [17.4065, 78.5500];

// Locality of a proposal: first locality name found in its name, else its section, else Uppal
export function localityOf(p) {
  const txt = (p.name || '') + ' ' + (p.section || '');
  const k = Object.keys(LOCALITIES).find((n) => txt.includes(n));
  return k || 'Uppal';
}
export const centerOf = (p) => LOCALITIES[localityOf(p)];

// Is this point a real lat/lng in India? (older drafts may hold schematic x/y points)
export const isLL = (pt) => Array.isArray(pt) && pt[0] > 6 && pt[0] < 38 && pt[1] > 68 && pt[1] < 98;

// Distance in metres between two [lat, lng] points
export function distM(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function routeLen(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += distM(pts[i - 1], pts[i]);
  return s;
}

// Move a point by metres north / east
export const offset = ([lat, lng], north, east) => [lat + north / 111320, lng + east / (111320 * Math.cos((lat * Math.PI) / 180))];

// Sample route: a few straight runs with turns, starting near the locality centre
export function sampleRoute(seed, center, lengthM) {
  const L = Math.max(150, Math.min(lengthM || 400, 1600));
  let s = seed * 7919 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let ang = rnd() * Math.PI * 2;
  let pt = offset(center, (rnd() - 0.5) * 500, (rnd() - 0.5) * 500);
  const out = [pt];
  const n = 3 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const seg = L / n;
    pt = offset(pt, Math.cos(ang) * seg, Math.sin(ang) * seg);
    out.push(pt.map((v) => Math.round(v * 1e6) / 1e6));
    ang += (rnd() < 0.5 ? -1 : 1) * (Math.PI / 2.6);
  }
  return out;
}

// Route of a proposal on the real map (drawn points, or a sample route for older data)
export function routeOf(p) {
  const pts = (p.gis && p.gis.pts) || [];
  if (pts.length > 1 && pts.every(isLL)) return pts;
  const n = parseInt(String(p.id).slice(-4), 10) || 1;
  return sampleRoute(n, centerOf(p), 600);
}

// Part of a route from distance d0 to d1 (metres) – used to colour executed stretches
export function subRoute(pts, d0, d1) {
  const out = []; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], seg = distM(a, b);
    const s0 = Math.max(d0, acc), s1 = Math.min(d1, acc + seg);
    if (s1 > s0 && seg > 0) {
      const lerp = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const p0 = lerp((s0 - acc) / seg), p1 = lerp((s1 - acc) / seg);
      if (!out.length) out.push(p0);
      out.push(p1);
    }
    acc += seg;
  }
  return out;
}

// Sample GIS layers around a centre: repeat-repair hotspots, high-traffic junctions, existing network
export function sampleLayers(center) {
  return {
    hotspots: [[-120, 80], [150, -260], [-40, 330], [260, 200]].map(([n, e]) => offset(center, n, e)),
    traffic: [[0, 0, 220], [380, -420, 160]].map(([n, e, r]) => ({ c: offset(center, n, e), r })),
    network: [
      { name: 'Existing 300 mm DI (2011)', pts: [offset(center, -300, -600), offset(center, -300, 0), offset(center, 250, 0), offset(center, 250, 500)] },
      { name: 'Existing 150 mm CI (1986)', pts: [offset(center, 450, -500), offset(center, 100, -500), offset(center, 100, 300)] },
    ],
  };
}

// Thematic GIS layers of tender 2.1.2.1 (sample positions around each locality; in production from the HMWSSB GIS).
// h = hash of the locality name so every locality gets stable but different sample values.
const h = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export function thematicLayers(name, center) {
  const k = h(name);
  const pick = (arr, i) => arr[(k + i) % arr.length];
  return {
    repairs: [[-120, 80], [150, -260], [-40, 330], [260, 200]].map(([n, e], i) => ({ ll: offset(center, n, e), n: 2 + ((k + i * 3) % 5), what: pick(['Pipe burst', 'Joint leak', 'Valve gland leak', 'House service leak'], i) })),
    pollution: [[200, -120], [-260, 260]].map(([n, e], i) => ({ ll: offset(center, n, e), what: pick(['Contaminated water complaint (MCC)', 'Low residual chlorine', 'Turbid supply'], i), n: 1 + ((k + i) % 4) })),
    overflow: [[-180, -320], [320, 40]].map(([n, e], i) => ({ ll: offset(center, n, e), what: pick(['Sewage overflow – manhole', 'Choked sewer line', 'Overflow into storm drain'], i), n: 1 + ((k + i * 2) % 5) })),
    manholes: [[60, -180], [-300, 60], [180, 360]].map(([n, e], i) => ({ ll: offset(center, n, e), what: pick(['Manhole reconstruction', 'Raising of manhole to road level', 'Manhole cover replaced'], i), id: 'MH-' + name.slice(0, 3).toUpperCase() + '-' + (100 + ((k + i * 7) % 800)) })),
    materials: [[-60, -60], [120, 140], [-220, -160]].map(([n, e], i) => ({ ll: offset(center, n, e), id: pick(['VLV', 'MHC', 'PIP'], i) + '-' + (20000 + ((k * 13 + i * 97) % 9000)), what: pick(['Sluice valve 150 mm (DI)', 'Manhole cover SFRC 560 mm', 'DI K7 pipe 150 mm – 6 m'], i), po: 'PO/STR/2025-26/' + (300 + ((k + i * 11) % 600)), on: pick(['2025-11-14', '2026-02-03', '2026-06-21', '2026-09-08'], i) })),
    traffic: [[0, 0, 220], [380, -420, 160]].map(([n, e, r]) => ({ c: offset(center, n, e), r })),
    // predictive risk of pipeline failure (sample model: pipe age, material, repair frequency, pressure zone)
    risk: [[-300, -300], [-300, 300], [300, -300], [300, 300], [0, 0]].map(([n, e], i) => ({ ll: offset(center, n, e), score: 0.25 + (((k + i * 37) % 70) / 100) })),
  };
}

// Base maps (need internet). Street map: OpenStreetMap. Satellite: Esri World Imagery.
export const BASEMAPS = {
  Street: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors', max: 19 },
  Satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery © Esri, Maxar, Earthstar Geographics', max: 19 },
};
