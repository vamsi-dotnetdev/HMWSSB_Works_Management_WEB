// Builds src/data/sor-master-2025-26.json from the estimate master payload (master.json of the
// estimate application). Run from the project folder: node tools/build-sor-master.mjs <path-to-master.json>
// Cleans the payload: drops the header row read as data in hire charges, removes entries without a
// usable rate, renames duplicate codes, and records every fix in meta.cleaning so it can be audited.
import fs from 'node:fs';

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const fixes = {};
const fix = (k) => { fixes[k] = (fixes[k] || 0) + 1; };

const num = (v) => {
  if (v === null || v === undefined || typeof v === 'boolean') return null;
  if (typeof v === 'string' && v.trim() === '') return null;
  const f = Number(v);
  return Number.isFinite(f) ? f : null;
};
const clean = (v) => String(v ?? '').split(/\s+/).filter(Boolean).join(' ');

const items = [];
const seen = {};
function add(x, kind) {
  let code = String(x.code || '').trim() || kind;
  seen[code] = (seen[code] || 0) + 1;
  if (seen[code] > 1) { fix('duplicate code renamed (#n suffix)'); code = `${code}#${seen[code]}`; }
  const subs = [];
  for (const s of x.subs || []) {
    const r = num(s.rate);
    const lab = String(s.label || '').trim();
    if (r === null || r <= 0 || !lab) { fix('sub-entry without label or rate dropped'); continue; }
    subs.push([lab, r]);
  }
  const rate = num(x.rate);
  if (!subs.length && (rate === null || rate <= 0)) { fix('entry without a rate dropped'); return; }
  const e = { c: code, n: clean(x.desc), u: String(x.unit || '').trim(), m: x.mode || '', sh: x.sheet || kind, y: x.year || '2025-26' };
  if (x.section) e.sec = x.section;
  if (x.review) e.rv = typeof x.review === 'string' ? x.review : 'Unit / year label to be confirmed by the client';
  if (subs.length) e.s = subs; else e.r = rate;
  items.push(e);
}

for (const x of src.phRates) add(x, 'public health engineering rates');
for (const x of src.catalogue) add(x, x.sheet || 'catalogue');
const nCatalogue = items.length;

const hire = [];
for (const h of src.hireCharges) {
  if (num(h.total) === null || /^\d+$/.test(String(h.machine).trim())) { fix('hire-charge header row read as data dropped'); continue; }
  hire.push({ machine: h.machine, unit: h.unit || 'Hour', hire: num(h.hire) || 0, fuel: num(h.fuel) || 0, crew: num(h.crew) || 0, total: num(h.total) });
}

const out = {
  meta: { ...src.meta, catalogueEntries: nCatalogue, cleaning: fixes },
  editions: src.editions, wageZones: src.wageZones, hmwssbZones: src.hmwssbZones,
  parameters: src.parameters, labourZones: src.labourVerifiedAcrossEditions,
  areaAllowances: src.areaAllowances, areaAllowanceRule: src.areaAllowanceRule,
  restrictedExcavationExtras: src.restrictedExcavationExtras, lead: src.lead,
  seigniorage: src.seigniorage, diPipesPriceVariation: src.diPipesPriceVariation,
  diSpecialsPerKg: src.diSpecialsPerKg, diPipesK7_4m: src.diPipesK7_4m,
  diSpecialsTees: src.diSpecialsTees, rccPipes: src.rccPipes,
  materials: src.materials, labour: src.labour, hire, items,
};
fs.writeFileSync('src/data/sor-master-2025-26.json', JSON.stringify(out));
console.log('catalogue entries', nCatalogue, 'hire', hire.length, fixes);
