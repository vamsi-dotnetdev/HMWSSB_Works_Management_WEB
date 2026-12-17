import { isLL } from './geo.js';
const boundaryFiles = import.meta.glob('../data/ward-boundaries.geojson', {
  query: '?raw',
  import: 'default',
  eager: true,
});

let wards = [];

try {
  const raw = boundaryFiles['../data/ward-boundaries.geojson'];
  if (raw) {
    const { features } = JSON.parse(raw);
    if (Array.isArray(features)) wards = features;
  }
} catch (error) {
  console.warn('Could not read ward boundaries:', error);
}

function insideRing([x, y], ring) {
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];

    if ((yi > y) !== (yj > y)) {
      const crossingX = xi + (xj - xi) * (y - yi) / (yj - yi);
      if (x < crossingX) inside = !inside;
    }
  }

  return inside;
}

export function wardIdForProposal(proposal) {
  const point =
    proposal.gis?.pts?.find(isLL) ??
    proposal.gis?.assets?.find((asset) => isLL(asset.ll))?.ll;

  if (!point) return null;

  // The app saves [latitude, longitude]. GeoJSON uses [longitude, latitude].
  const coordinate = [Number(point[1]), Number(point[0])];

  const ward = wards.find(({ geometry }) => {
    if (geometry?.type === 'Polygon') {
      const [outer, ...holes] = geometry.coordinates;
      return insideRing(coordinate, outer) &&
        !holes.some((ring) => insideRing(coordinate, ring));
    }

    if (geometry?.type === 'MultiPolygon') {
      return geometry.coordinates.some(([outer, ...holes]) =>
        insideRing(coordinate, outer) &&
        !holes.some((ring) => insideRing(coordinate, ring))
      );
    }

    return false;
  });

  return ward?.properties?.wardId ?? null;
}