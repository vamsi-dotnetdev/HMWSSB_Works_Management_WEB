import { genAbs, qty, rateOf, ITEMS, sizeTxt, gisLen } from './estimate.js';
import { dimsOf } from './constants.js';
import { save } from './export.js';
import { BASEMAPS, centerOf, isLL, sampleLayers } from './geo.js';
import hmLogoUrl from '../assets/hmwssb-logo.png';

const money = (n) => Number(n).toLocaleString('en-IN', {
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
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;

    for (const point of points) {
      const [x, y] = project(point, zoom);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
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
      image.onload = image.onerror = null;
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
          TILE_SIZE,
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
  const route = (proposal.gis?.pts || [])
    .filter(isLL)
    .map((point) => point.map(Number));
  const assets = (proposal.gis?.assets || []).filter((asset) => isLL(asset?.ll));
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
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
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
    ctx.arc(x, y, index ? 4.5 : 6, 0, 2 * Math.PI);
    ctx.fillStyle = ROUTE_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  assets.forEach((asset) => drawAsset(ctx, toPixel(asset.ll), asset.k));
  return { canvas, loadedTiles, assets, route };
}

async function appendGisPage(pdf, proposal, layout) {
  const { canvas, loadedTiles, assets, route } = await makeGisSnapshot(proposal);
  const x = 16, width = 178, top = 55;
  const height = width * MAP_HEIGHT / MAP_WIDTH;

  layout.newPage();
  layout.heading('GIS Site Map');
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);

  const length = Math.round(gisLen(route)).toLocaleString('en-IN');
  pdf.text(`Proposed pipeline length: ${length} m`, x, 50);
  pdf.addImage(canvas, 'PNG', x, top, width, height);

  let y = top + height + 6;
  pdf.text(
    loadedTiles
      ? BASEMAPS.Street.attr
      : 'Street map unavailable. Saved GIS layers are shown.',
    x,
    y,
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
  pdf.text(`Proposed pipeline / route points (${route.length})`, x + 11, y);

  y += 7;
  for (const [key, style] of Object.entries(ASSET_STYLES)) {
    const symbol = document.createElement('canvas');
    symbol.width = 26;
    symbol.height = 26;
    drawAsset(symbol.getContext('2d'), [13, 13], key);
    pdf.addImage(symbol, 'PNG', x, y - 4, 5, 5, 'gis-legend-' + key);

    const count = assets.filter(
      (asset) => (ASSET_STYLES[asset.k] ? asset.k : 'mh') === key,
    ).length;
    pdf.text(`${style.label} (${count})`, x + 6, y);
    y += 6;
  }
}

const LEFT = 16;
const WIDTH = 178;
const TOP = 30;
const BOTTOM = 275;
const INK = '#172b42';
const BLUE = '#143951';
const BORDER = '#c4d1dc';

const DETAIL_COLUMNS = [
  { label: 'No.', width: 11 },
  { label: 'Description / measurement', width: 46 },
  { label: 'Quantity', width: 16, numeric: true },
  { label: 'L (m)', width: 12, numeric: true },
  { label: 'B (m)', width: 12, numeric: true },
  { label: 'D (m)', width: 12, numeric: true },
  { label: 'Measured\nqty.', width: 18, numeric: true },
  { label: 'Unit', width: 11 },
  { label: 'Rate (INR)', width: 19, numeric: true },
  { label: 'Amount (INR)', width: 21, numeric: true },
];

function makeLayout(pdf, p, hmLogo) {
  let y = TOP;

  const font = (size, weight = 'normal', color = INK) => {
    pdf.setFont('helvetica', weight);
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  };

  const clean = (value) => String(value ?? '').replaceAll('₹', 'INR ');

const start = () => {
  const mid = LEFT + WIDTH / 2;

  // First page only
  if (pdf.getNumberOfPages() === 1) {

    // HMWSSB Board heading
    const board =
      'HYDERABAD METROPOLITAN WATER SUPPLY & SEWERAGE BOARD';

    font(10.5, 'bold', INK);

    // Centre the logo and board name together
    const x =
      mid - (15 + 3 + pdf.getTextWidth(board)) / 2;

    // HMWSSB logo
    pdf.addImage(
      hmLogo,
      'PNG',
      x,
      10,
      15,
      10.07
    );

    // Board name
    pdf.text(
      board,
      x + 18,
      16.5
    );

    // Dynamic hierarchy from Work Details
    const hierarchy = [
      p.circle,
      p.division,
      p.section,
    ]
      .map((v) => String(v ?? '').trim())
      .filter(Boolean)
      .join(' · ');

    y = 25;

    // Circle, Division and Section
    if (hierarchy) {
      font(9.5, 'normal', '#526170');

      for (const line of pdf.splitTextToSize(
        hierarchy,
        WIDTH
      )) {
        pdf.text(line, mid, y, {
          align: 'center',
        });

        y += 4.5;
      }
    }

// Main proposal heading
pdf.setFillColor('#153D64');

pdf.rect(
  LEFT,
  y,
  WIDTH,
  10,
  'F'
);

font(13, 'bold', '#FFFFFF');

pdf.text(
  'Proposal Estimate',
  mid,
  y + 6.6,
  { align: 'center' }
);

y += 10;

return;
  }

  // Second page onwards
  // Only proposal identification is displayed

  font(9, 'normal', BLUE);

  pdf.text(
    'Works Management  |  ' + clean(p.id || 'DRAFT'),
    LEFT,
    22
  );

  pdf.setDrawColor(BLUE);
  pdf.setLineWidth(0.45);

  pdf.line(
    LEFT,
    25,
    LEFT + WIDTH,
    25
  );

  y = TOP;
};

  const newPage = () => {
    pdf.addPage();
    start();
  };

  const ensure = (height, repeat) => {
    if (y + height <= BOTTOM) return;
    newPage();
    if (repeat) repeat();
  };

// Common section heading
const heading = (title) => {
  const gap = y > TOP ? 6 : 0;

  ensure(gap + 18);

  // Space between sections
  if (y > TOP) {
    y += gap;
  }

  // Navy-blue heading background
  pdf.setFillColor('#153D64');

  pdf.rect(
    LEFT,
    y,
    WIDTH,
    9,
    'F'
  );

  // Heading text
  font(11, 'bold', '#FFFFFF');

  pdf.text(
    title,
    LEFT + 2,
    y + 5.9
  );

  // Restore normal text colour
  font(10, 'normal', INK);

  y += 9;
};

  const paragraph = (text) => {
    font(10);
    const lines = pdf.splitTextToSize(clean(text), WIDTH);
    for (const line of lines) {
      ensure(5);
      font(10);
      pdf.text(line, LEFT, y + 3.6);
      y += 5;
    }
    y += 3;
  };

  function row(columns, values, options = {}) {
    const {
      fill = '#ffffff',
      bold = false,
      repeat,
      total = false,
      compact = false,
    } = options;

    const lineHeight = compact ? 3.9 : 4.1;
    const padding = compact ? 1.25 : 1.8;
    const size = 8.3;

    font(size, bold ? 'bold' : 'normal');

    const cells = columns.map((column, i) =>
      pdf.splitTextToSize(clean(values[i]), column.width - 4)
    );
    const count = Math.max(1, ...cells.map((lines) => lines.length));
    const rowHeight = count * lineHeight + padding * 2;

    if (rowHeight <= BOTTOM - TOP - (repeat ? 24 : 0)) {
      ensure(rowHeight, repeat);
    }

    let offset = 0;
    while (offset < count) {
      ensure(lineHeight + padding * 2, repeat);
      const take = Math.min(
        count - offset,
        Math.floor((BOTTOM - y - padding * 2) / lineHeight),
      );
      const height = take * lineHeight + padding * 2;
      let x = LEFT;

      columns.forEach((column, i) => {
        pdf.setFillColor(column.shade || fill);
        pdf.setDrawColor(BORDER);
        pdf.setLineWidth(0.15);
        pdf.rect(x, y, column.width, height, 'FD');

        font(
  size,
  (bold || column.shade) ? 'bold' : 'normal'
);
        const right = column.numeric && !options.header;

        cells[i].slice(offset, offset + take).forEach((line, index) => {
          pdf.text(
            line,
            right ? x + column.width - 2 : x + 2,
            y + padding + 2.8 + index * lineHeight,
            { align: right ? 'right' : 'left' },
          );
        });

        x += column.width;
      });

      y += height;
      offset += take;

      if (offset < count) {
        newPage();
        if (repeat) repeat();
      }
    }

    if (total) y += 5;
  }

  function footer() {
    const count = pdf.getNumberOfPages();
    for (let page = 1; page <= count; page++) {
      pdf.setPage(page);
      pdf.setDrawColor(BORDER);
      pdf.setLineWidth(0.2);
      pdf.line(LEFT, 281, LEFT + WIDTH, 281);
      font(8, 'normal', BLUE);
      pdf.text('HMWSSB | Proposal Estimate', LEFT, 287);
      pdf.text(`Page ${page} of ${count}`, LEFT + WIDTH, 287, { align: 'right' });
    }
  }

  start();
  return { newPage, ensure, heading, paragraph, row, footer };
}

function estimateGroups(proposal) {
  const estimates = proposal.ests?.length ? proposal.ests : ['Detailed estimate 1'];
  const index = new Map(estimates.map((name) => [name, []]));

  for (const line of proposal.lines) {
    (index.get(line.est) || index.get(estimates[0])).push(line);
  }

  return index;
}

function renderDetailedEstimate(layout, proposal) {
  layout.ensure(55);
  layout.heading('Detailed Estimate');

  const tableHeader = () => layout.row(
    DETAIL_COLUMNS,
    DETAIL_COLUMNS.map(({ label }) => label),
    { fill: '#dfeaf3', bold: true, header: true },
  );
  const merged = [{ width: 11 }, { width: WIDTH - 11 }];
  const subheading = [{ width: WIDTH }];

  for (const [name, lines] of estimateGroups(proposal)) {
    const groups = new Map();

    for (const line of lines) {
      const group = line.grp || 'Items from SoR & Master Data';
      if (!groups.has(group)) groups.set(group, new Map());
      const items = groups.get(group);
      if (!items.has(line.item)) items.set(line.item, []);
      items.get(line.item).push(line);
    }

    const repeat = () => {
      layout.row(subheading, [`${name} - continued`], { fill: '#edf3f7', bold: true });
      tableHeader();
    };

    layout.ensure(40);
    layout.row(subheading, [`${name} - Measurements`], { fill: '#edf3f7', bold: true });
    tableHeader();

    let itemNumber = 0;

    for (const [group, items] of groups) {
      layout.ensure(28, repeat);
      layout.row(subheading, [group], { fill: '#edf3f7', bold: true, repeat });

      for (const [itemId, rows] of items) {
        const item = ITEMS[itemId];
        const dims = dimsOf(item);
        itemNumber++;

        layout.ensure(21, repeat);
        layout.row(merged, [itemNumber, item.n], { fill: '#f4f7fa', bold: true, repeat });

        rows.forEach((line, index) => {
          const variant = sizeTxt(item, line);
          const description = [line.desc, variant].filter(Boolean).join(' | ') ||
            (line.f || line.q != null ? line.rule || 'Derived quantity' : 'Measurement');

          const measured = qty(line);
          const rate = rateOf(line);
          const inputs = line.f || line.q != null ? ['', '', '', ''] : [
            line.N ?? '',
            dims.includes('L') ? line.L ?? '' : '',
            dims.includes('B') ? line.B ?? '' : '',
            dims.includes('D') ? line.D ?? '' : '',
          ];

          layout.row(DETAIL_COLUMNS, [
            `${itemNumber}.${index + 1}`,
            description,
            ...inputs,
            money(measured),
            item.u,
            money(rate),
            money(measured * rate),
          ], { repeat });
        });
      }
    }

    if (!lines.length) {
      layout.row(subheading, ['No items added.'], { repeat });
    }

    const amountColumn = DETAIL_COLUMNS[DETAIL_COLUMNS.length - 1];
    const subtotal = lines.reduce((sum, line) => sum + qty(line) * rateOf(line), 0);
    layout.row(
      [{ width: WIDTH - amountColumn.width }, amountColumn],
      [`${name} - total`, money(subtotal)],
      { fill: '#dfeaf3', bold: true, repeat, total: true },
    );
  }
}

export async function downloadEstimatePDF(p) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });

  pdf.setProperties({
    title: 'HMWSSB Proposal Estimate - ' + p.id,
    subject: 'Works Management',
  });

// Load the HMWSSB logo before generating the PDF
const response = await fetch(hmLogoUrl);

if (!response.ok) {
  throw new Error('Could not load the HMWSSB logo');
}

const hmLogo = new Uint8Array(
  await response.arrayBuffer()
);

// Generate PDF layout with proposal hierarchy
const layout = makeLayout(pdf, p, hmLogo);
  const summaryColumns = [{ width: 131 }, { width: 47, numeric: true }];
  const metadataColumns = [
  {
    width: 36,
    shade: '#EFF5FA',
  },
  {
    width: WIDTH - 36,
  },
];

  layout.row(
  metadataColumns,
  ['Proposal ID', p.id || 'DRAFT']
);

  for (const [label, value] of [
    ['Name of work', p.name || 'Untitled work'],
    ['Proposal type', p.proposalType || 'Unspecified'],
    ['Reference', p.just || '-'],
    [
      'Rate basis',
      `SoR ${p.sor || '-'} | Monthly rates: ${p.month || '-'} | Price date: ${p.pd || '-'}`,
    ],
  ]) {
    layout.row(metadataColumns, [label, value]);
  }

// Work Report
layout.ensure(22);

layout.heading('Work Report');

layout.row(
  [
    { width: WIDTH }
  ],
  [
    p.workReport || '-'
  ]
);

// Detailed Estimate
renderDetailedEstimate(layout, p);

  const totals = genAbs(p);
  const abstractHeader = () => layout.row(
    summaryColumns,
    ['Particulars', 'Amount (INR)'],
    { fill: '#dfeaf3', bold: true, header: true },
  );

  layout.ensure(34);
  layout.heading('General Abstract');
  abstractHeader();

  for (const [label, amount] of [
    ['Works subtotal', totals.part1],
    ['Seigniorage', totals.sg.total],
    ...[...totals.add, ...totals.ls].map((row) => [row.n, row.a]),
  ]) {
    layout.row(summaryColumns, [label, money(amount)], {
      repeat: abstractHeader,
      compact: true,
    });
  }

  layout.ensure(14, abstractHeader);
  layout.row(summaryColumns, ['Rounding', money(totals.round)], { compact: true });
  layout.row(summaryColumns, ['Estimate total', money(totals.total)], {
    fill: '#dfeaf3',
    bold: true,
    repeat: abstractHeader,
    compact: true,
  });

  await appendGisPage(pdf, p, layout);
  layout.footer();

  return save(
    pdf.output('blob'),
    p.id.replace(/[^a-z0-9-]/gi, '-') + '-estimate.pdf',
  );
}