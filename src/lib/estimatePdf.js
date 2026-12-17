import { genAbs, qty, rateOf, ITEMS, sizeTxt, gisLen } from './estimate.js';
import { save } from './export.js';
import { BASEMAPS, centerOf, isLL, sampleLayers } from './geo.js';

const money = (value) =>
  'INR ' + Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const TILE_SIZE = 256;
const MAP_WIDTH = 1000;
const MAP_HEIGHT = 570;
const MAP_PADDING = 54;
const NETWORK_COLOR = '#475569';
const ROUTE_COLOR = '#0b4fa8';

const ASSET_STYLES = {
  valve: { label: 'Valve', color: '#16a34a' },
  mh: { label: 'Manhole', color: '#0b3d91' },
  res: { label: 'Reservoir', color: '#0891b2', letter: 'R' },
  ph: { label: 'Pump house', color: '#7c3aed', letter: 'P' },
};

function project([lat, lng], zoom) {
  const sin = Math.sin(lat * Math.PI / 180);
  const size = TILE_SIZE * 2 ** zoom;

  return [
    size * (Number(lng) + 180) / 360,
    size * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)),
  ];
}

function fitMap(points) {
  for (let zoom = Math.min(BASEMAPS.Street.max, 18); zoom >= 0; zoom--) {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;

    for (const point of points) {
      const [x, y] = project(point, zoom);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }

    if (
      right - left <= MAP_WIDTH - 2 * MAP_PADDING &&
      bottom - top <= MAP_HEIGHT - 2 * MAP_PADDING
    ) {
      return {
        zoom,
        left: (left + right - MAP_WIDTH) / 2,
        top: (top + bottom - MAP_HEIGHT) / 2,
      };
    }
  }
}

function loadTile(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';

    const finish = (tile) => {
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      resolve(tile);
    };

    const timer = setTimeout(() => {
      finish(null);
      image.removeAttribute('src');
    }, 4500);

    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  });
}

async function drawStreetTiles(ctx, { zoom, left, top }) {
  const tiles = [];

  for (let x = Math.floor(left / TILE_SIZE); x < Math.ceil((left + MAP_WIDTH) / TILE_SIZE); x++) {
    for (let y = Math.floor(top / TILE_SIZE); y < Math.ceil((top + MAP_HEIGHT) / TILE_SIZE); y++) {
      const url = BASEMAPS.Street.url
        .replace('{z}', zoom)
        .replace('{x}', x)
        .replace('{y}', y);

      tiles.push(loadTile(url).then((image) => {
        if (!image) return false;

        ctx.drawImage(
          image,
          Math.round(x * TILE_SIZE - left),
          Math.round(y * TILE_SIZE - top),
          TILE_SIZE,
          TILE_SIZE
        );
        return true;
      }));
    }
  }

  return (await Promise.all(tiles)).filter(Boolean).length;
}

function drawAsset(ctx, [x, y], kind) {
  const { color, letter } = ASSET_STYLES[kind] || ASSET_STYLES.mh;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#fff';

  if (kind === 'valve') {
    for (const direction of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(direction * 10, -7);
      ctx.lineTo(direction * 10, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (letter) {
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 0, 0);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  ctx.restore();
}

async function makeGisSnapshot(proposal) {
  const route = (proposal.gis?.pts || []).filter(isLL);
  const assets = (proposal.gis?.assets || []).filter((asset) => isLL(asset?.ll));

  // Use the same sample network as the estimate's GIS Site Map.
  const network = sampleLayers(centerOf(proposal)).network;
  const extent = [
    ...route,
    ...assets.map((asset) => asset.ll),
    ...network.flatMap(({ pts }) => pts),
  ];
  const view = fitMap(extent);

  const canvas = document.createElement('canvas');
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  const loadedTiles = await drawStreetTiles(ctx, view);

  const toPixel = (point) => {
    const [x, y] = project(point, view.zoom);
    return [x - view.left, y - view.top];
  };

  const drawLine = (points, color, width, dash = []) => {
    if (points.length < 2) return;

    ctx.beginPath();
    points.forEach((point, index) => {
      const [x, y] = toPixel(point);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  network.forEach(({ pts }) => drawLine(pts, NETWORK_COLOR, 4, [9, 7]));
  drawLine(route, '#fff', 9);
  drawLine(route, ROUTE_COLOR, 6);

  route.forEach((point, index) => {
    const [x, y] = toPixel(point);
    ctx.beginPath();
    ctx.arc(x, y, index === 0 ? 6 : 4.5, 0, 2 * Math.PI);
    ctx.fillStyle = ROUTE_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  assets.forEach((asset) => drawAsset(ctx, toPixel(asset.ll), asset.k));

  return { canvas, loadedTiles, assets, route };
}

async function appendGisPage(pdf, proposal) {
  const { canvas, loadedTiles, assets, route } = await makeGisSnapshot(proposal);
  const x = 16;
  const width = 178;
  const top = 31;
  const height = width * MAP_HEIGHT / MAP_WIDTH;

pdf.addPage();

pdf.setFont('helvetica', 'bold');
pdf.setFontSize(15);
pdf.text('GIS Site Map', x, 20);

pdf.setFont('helvetica', 'normal');
pdf.setFontSize(9);
const length = Math.round(gisLen(route)).toLocaleString('en-IN');
pdf.text(`Proposed pipeline length: ${length} m`, x, 26);

pdf.addImage(canvas, 'PNG', x, top, width, height);

  let y = top + height + 6;
  pdf.text(
    loadedTiles ? BASEMAPS.Street.attr : 'Street map unavailable. Saved GIS layers are shown.',
    x,
    y
  );

  y += 8;
  pdf.setDrawColor(NETWORK_COLOR);
  pdf.setLineWidth(0.6);
  pdf.setLineDashPattern([1.4, 1], 0);
  pdf.line(x, y - 1, x + 8, y - 1);
  pdf.setLineDashPattern([], 0);
  pdf.text('Existing network (sample)', x + 11, y);

  y += 6;
  pdf.setDrawColor(ROUTE_COLOR);
  pdf.line(x, y - 1, x + 8, y - 1);
  pdf.text('Proposed pipeline / route points (' + route.length + ')', x + 11, y);

  y += 7;
for (const [key, style] of Object.entries(ASSET_STYLES)) {
  const symbol = document.createElement('canvas');
  symbol.width = 26;
  symbol.height = 26;

  drawAsset(symbol.getContext('2d'), [13, 13], key);
  pdf.addImage(symbol, 'PNG', x, y - 4, 5, 5, 'gis-legend-' + key);

  const count = assets.filter((asset) => {
    const kind = ASSET_STYLES[asset.k] ? asset.k : 'mh';
    return kind === key;
  }).length;

  pdf.text(style.label + ' (' + count + ')', x + 6, y);
  y += 6;
}
}

export async function downloadEstimatePDF(p) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  let y = 18;

  function write(text, heading = false) {
    pdf.setFont('helvetica', heading ? 'bold' : 'normal');
    pdf.setFontSize(heading ? 13 : 10);

    for (const line of pdf.splitTextToSize(String(text), 178)) {
      if (y > 280) {
        pdf.addPage();
        y = 18;
      }

      pdf.text(line, 16, y);
      y += heading ? 7 : 5;
    }

    if (heading) y += 2;
  }

  write('HMWSSB Works Management | Proposal Estimate', true);
  write(p.id + ' | ' + (p.proposalType || 'Unspecified') + ' | ' + (p.name || 'Untitled work'));
  write('Reference: ' + (p.just || '-'));
  write('SoR: ' + (p.sor || '-') + ' | Monthly rates: ' + (p.month || '-') + ' | Price date: ' + (p.pd || '-'));
  write('Work Report', true);
  write(p.workReport || '-');
  write('Detailed Estimate', true);

  for (const [index, line] of p.lines.entries()) {
    const item = ITEMS[line.item];
    write((index + 1) + '. ' + item.n + ' ' + sizeTxt(item, line));
    write(qty(line) + ' ' + item.u + ' × ' + money(rateOf(line)) + ' = ' + money(qty(line) * rateOf(line)));
  }

  const totals = genAbs(p);
  write('General Abstract', true);
  write('Works subtotal: ' + money(totals.part1));
  write('Seigniorage: ' + money(totals.sg.total));

  for (const row of [...totals.add, ...totals.ls]) {
    write(row.n + ': ' + money(row.a));
  }

  write('Rounding: ' + money(totals.round));
  write('Estimate total: ' + money(totals.total));

  await appendGisPage(pdf, p);

  return save(
    pdf.output('blob'),
    p.id.replace(/[^a-z0-9-]/gi, '-') + '-estimate.pdf'
  );
}