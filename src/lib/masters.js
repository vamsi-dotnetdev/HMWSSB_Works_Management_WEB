// Demo masters maintained by the Administrator (sample data for the prototype)

import { MONTHLY, LABOUR_IDX } from './execution.js';
import { ITEMS } from './estimate.js';

export const PENALTIES = [['PPE not used by workers', 5000], ['Barricading / night lighting missing', 10000], ['Debris not carted within 24 hours', 5000], ['Trench not restored to road level', 10000], ['Manhole cover not flush with road', 5000], ['Unsafe excavation – no shoring / dewatering', 15000]];

export const AGENCIES = [
  { id: 'AG-0141', n: 'M/s Alpha Infra Works', cls: 'Class I (Civil)', gst: '36AAKFA1234B1Z5', pan: 'AAKFA1234B', valid: '2028-03-31', works: 6, rating: 4 },
  { id: 'AG-0177', n: 'M/s Beta Pipeline Contractors', cls: 'Class I (Civil)', gst: '36AAGFB5678C1Z2', pan: 'AAGFB5678C', valid: '2027-09-30', works: 4, rating: 4 },
  { id: 'AG-0203', n: 'M/s Gamma Civil Engineers', cls: 'Class II (Civil)', gst: '36AAHFG9012D1Z9', pan: 'AAHFG9012D', valid: '2027-12-31', works: 3, rating: 3 },
  { id: 'AG-0219', n: 'M/s Delta Electro-Mech Services', cls: 'Class I (Electrical)', gst: '36AAJFD3456E1Z1', pan: 'AAJFD3456E', valid: '2028-06-30', works: 2, rating: 5 },
  { id: 'AG-0230', n: 'M/s Epsilon Water Solutions', cls: 'Class III (Civil)', gst: '36AAKFE7890F1Z4', pan: 'AAKFE7890F', valid: '2026-12-31', works: 1, rating: 3 },
];

// Month-wise rates derived from the same indices that drive price adjustment
const BASE = [['Cement OPC 53 grade', 'MT', 6850, 'Cement'], ['HYSD steel bars Fe 500', 'Kg', 72.4, 'Steel'], ['DI K7 pipe 300 mm', 'Rmt', null, 'DI pipes'], ['DI K7 pipe 150 mm', 'Rmt', null, 'DI pipes'], ['Man mazdoor (unskilled) – daily wage', 'Day', 605, LABOUR_IDX]];
export function monthlyRates() {
  const di = (size) => (ITEMS.di_k7.s.find((s) => s.s === size) || { r: 0 }).r;
  return BASE.map(([n, u, base, cat]) => {
    const b = base || di(n.includes('300') ? '300' : '150');
    return { n, u, cat, rates: MONTHLY.idx[cat].map((x) => Math.round(b * x) / 100) };
  });
}

export const SOR_VERSIONS = [
  { y: '2025-26', status: 'Current', pub: '2025-04-01', addenda: [{ n: 'Addendum 1 – HMWSSB analysis of rates (July 2025 monthly rates)', eff: '2025-08-30' }] },
  { y: '2024-25', status: 'Archived', pub: '2024-04-01', addenda: [{ n: 'Addendum 1 – revised monthly rates', eff: '2024-10-01' }] },
  { y: '2023-24', status: 'Archived', pub: '2023-04-01', addenda: [] },
  { y: '2022-23', status: 'Archived', pub: '2022-04-01', addenda: [] },
  { y: '2021-22', status: 'Archived', pub: '2021-04-01', addenda: [] },
];

export const USERS = [
  { id: 'mgr.uppal', role: 'Manager', place: 'Section Uppal', active: true },
  { id: 'mgr.ramanthapur', role: 'Manager', place: 'Section Ramanthapur', active: true },
  { id: 'dgm.subdiv2', role: 'DGM', place: 'Sub-division 2', active: true },
  { id: 'gm.div6', role: 'GM', place: 'Division 6', active: true },
  { id: 'cgm.om3', role: 'CGM', place: 'O&M Circle 3', active: true },
  { id: 'dir.engg', role: 'Director', place: 'Head Office', active: true },
  { id: 'cdc.gis', role: 'CDC', place: 'Head Office', active: true },
  { id: 'fin.works', role: 'Finance', place: 'Finance Wing', active: true },
  { id: 'enc.ho', role: 'ENC', place: 'Head Office', active: true },
  { id: 'spt.team4', role: 'SPT', place: 'O&M Circle 3', active: true },
  { id: 'agency.alpha', role: 'Agency', place: 'M/s Alpha Infra Works', active: true },
  { id: 'qc.thirdparty', role: 'QC', place: 'Third-party QC agency', active: false },
];

export const FUNCTIONS = ['Create proposal / estimate', 'Approve proposals', 'Accord AS / TS', 'Tender, LOA, Schedule A', 'Record e-MBook', 'Check / test-check measurements', 'Safety forms & penalties', 'QC tests', 'Bills – prepare', 'Bills – approve & pay', 'Working estimate / deviation / EOAT', 'Masters & users'];
const P = (s) => s.split('');
// default permission matrix: role -> string of 1/0 per function
export const PERMS0 = {
  Manager: P('100010101010'), DGM: P('110001101010'), GM: P('111101101110'), CGM: P('111101100110'), Director: P('111100000110'),
  CDC: P('010000000000'), Finance: P('011000000100'), ED: P('010000000000'), MD: P('010000000000'), ENC: P('010000000010'), Admin: P('000000000001'),
  Agency: P('000000000000'), SPT: P('000000100000'), QC: P('000000010000'),
};

// approval time limit (days) per proposal step, used for overdue alerts
export const TIME0 = [0, 3, 3, 3, 3, 5, 3, 7, 3, 3, 5, 7, 7, 3, 7];
