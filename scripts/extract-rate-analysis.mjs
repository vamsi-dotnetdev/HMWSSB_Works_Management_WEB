// Builds src/data/rate-analysis-2025-26.json – the rate analysis (how each rate is built up) of every
// item in the client's standard data sheets "PH Data" and " Buildings Data" (tender 2.1.1.4, SRS MD-03).
// Usage:  npm run extract-analysis -- "<path to Data_2025-26_July2025 (dt.30.08.2025).xls>" [output.json]
//
// Layout of both sheets (0-based columns): code in A or B, description C, unit D, quantity E, rate F,
// amount G. The row that closes an analysis carries the final unit in the column before "Gravel" and the
// seigniorage factors (Gravel, Sand, Metal, Bricks, Stone slabs) in the five columns from "Gravel".

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const SRC = process.argv[2];
const OUT = process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/rate-analysis-2025-26.json');
if (!SRC) { console.error('Usage: npm run extract-analysis -- <workbook.xls> [output.json]'); process.exit(1); }

const wb = XLSX.read(fs.readFileSync(SRC), { type: 'buffer' });
const CODE = /^\(?([A-Z]{2,5}(?:-[A-Z0-9]+)+)\)?$/;
const txt = (v) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim());
const isNum = (v) => typeof v === 'number' && isFinite(v);
const r2 = (v) => (isNum(v) ? Math.round(v * 100) / 100 : null);
const r4 = (v) => (isNum(v) ? Math.round(v * 100000) / 100000 : null);

const out = [];
for (const [name, label] of [['PH Data', 'Public Health'], [' Buildings Data', 'Buildings']]) {
  const ws = wb.Sheets[name];
  if (!ws) throw new Error('Sheet not found: "' + name + '"');
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  // header row with "Gravel": the final unit is in the column before it
  let g = -1;
  for (let r = 0; r < 15 && g < 0; r++) g = rows[r].findIndex((x) => txt(x).toLowerCase() === 'gravel');
  if (g < 0) throw new Error('No "Gravel" header in ' + name);
  const U = g - 1;
  const NAMES = ['gravel', 'sand', 'metal', 'bricks', 'slab'];

  let code = '', title = '', sub = '', lines = [], lastTitle = '';
  for (let r = 0; r < rows.length; r++) {
    const v = rows[r];
    const c0 = txt(v[0]), c1 = txt(v[1]), desc = txt(v[2]);
    const codeCell = [c0, c1].find((x) => CODE.test(x));
    if (codeCell) { code = CODE.exec(codeCell)[1]; title = desc; sub = ''; lines = []; continue; }
    // PH Data, after the coded items: items numbered "47", "48" … in column B with their name in C
    if (label === 'Public Health' && /^\d+$/.test(c1) && desc.length > 20 && ![v[3], v[4], v[5], v[6]].some(isNum)) {
      code = 'PH item ' + c1; title = desc; sub = ''; lines = []; continue;
    }
    const nums = [v[4], v[5], v[6]];
    const fac = NAMES.map((_, i) => v[g + i]);
    const finalRow = txt(v[U]) && fac.some(isNum) && fac.every((x) => isNum(x) || txt(x) === '');
    if (finalRow) {
      const rate = isNum(v[6]) ? v[6] : isNum(v[5]) ? v[5] : null;
      if (rate && lines.length) {
        const f = {}; NAMES.forEach((k, i) => { if (isNum(fac[i]) && fac[i]) f[k] = r4(fac[i]); });
        out.push({
          id: 'RA' + (out.length + 1), src: label, row: r + 1, code: code || null,
          n: (title || lastTitle).slice(0, 300), sub: sub ? sub.slice(0, 160) : null,
          u: txt(v[U]), rate: r2(rate), f,
          lines: lines.slice(0, 60),
        });
      }
      lines = [];
      continue;
    }
    // a sub-entry heading such as "i | 80 mm dia pipe" (roman / number in A or B, text in C, no numbers)
    if (desc && !nums.some(isNum) && (/^[ivx]+$|^\d+$|^[a-z]\)$/i.test(c0) || /^[ivx]+$|^\(?[a-z0-9]+\)?$/i.test(c1)) && !CODE.test(c1)) { sub = desc; lines = []; continue; }
    if (!desc && !nums.some(isNum)) continue;
    if (desc && !nums.some(isNum) && !txt(v[3])) {
      // a text line: a section heading (A. MATERIALS:, (a) LABOUR:) or a note / title
      if (!code && !lines.length && desc.length > 25) lastTitle = desc;
      lines.push({ t: desc.slice(0, 200) });
      continue;
    }
    lines.push({ t: desc.slice(0, 200), u: txt(v[3]) || null, q: r4(v[4]), r: r2(v[5]), a: r2(v[6]) });
  }
}

fs.writeFileSync(OUT, JSON.stringify({
  meta: { file: path.basename(SRC), sheets: ['PH Data', 'Buildings Data'], generated: new Date().toISOString().slice(0, 10), count: out.length },
  items: out,
}));
console.log(out.length + ' rate analyses written to ' + OUT);
