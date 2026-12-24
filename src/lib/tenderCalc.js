import { r2 } from './format.js';

// percentage in simple words: -3.1 -> "3.1% below", 1.2 -> "1.2% above", 0 -> "At par"
export const pct4 = (q) => +(+q || 0).toFixed(4);
export const pctText = (q) => (pct4(q) === 0 ? 'At par' : Math.abs(pct4(q)) + '% ' + (q < 0 ? 'below' : 'above'));

// quoted amount -> quoted % (kept with 8 decimals so the amount comes back exact to the paisa)
export const pctOfAmount = (ecv, amount) => (ecv > 0 ? +(((+amount - ecv) / ecv) * 100).toFixed(8) : 0);

// full working for one quoted percentage
export function tenderCalc(ecv, q, gstPct = 18) {
  const quoted = r2(ecv * (1 + (+q || 0) / 100));
  const gst = r2((quoted * gstPct) / 100);
  return {
    ecv: r2(ecv),
    q: +q || 0,
    diff: r2(quoted - ecv),
    quoted,
    gstPct,
    gst,
    withGst: r2(quoted + gst),
    emd: r2(ecv * 0.01),
    fsd: r2(quoted * 0.025),
  };
}

const TERMS = [
  ['BOQ', 'Bill of Quantities – list of items, quantities and rates of the tender'],
  ['ECV', 'Estimated Contract Value – total of the BOQ (Part I of the estimate, without GST)'],
  ['SoR', 'Schedule of Rates – the approved rate list'],
  ['TS', 'Technical Sanction – the estimate is locked after this'],
];

const UNITS = {
  cum: 'Cubic metre (volume)', sqm: 'Square metre (area)', rmt: 'Running metre (length)', rm: 'Running metre (length)',
  mtr: 'Metre (length)', each: 'Per piece', no: 'Number', nos: 'Numbers', unit: 'Per unit', joint: 'Per joint',
  'each joint': 'Per joint', 'each cut': 'Per cut', kg: 'Kilogram', kgs: 'Kilogram', mt: 'Metric tonne', t: 'Tonne',
  kl: 'Kilolitre (1,000 litres)', ltr: 'Litre', litre: 'Litre', day: 'Per day', hour: 'Per hour', set: 'Per set',
  job: 'Per job', ls: 'Lump sum',
};

// key of one BOQ: the short forms, and only the units used in this BOQ
export function boqKey(rows) {
  const used = [...new Set(rows.map((r) => (r.it ? r.it.u : '')).filter(Boolean))];
  return { terms: TERMS, units: used.map((u) => [u, UNITS[u.toLowerCase().replace(/\.$/, '')] || 'Unit of the SoR item']) };
}