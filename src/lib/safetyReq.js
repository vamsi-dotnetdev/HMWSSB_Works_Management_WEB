// Project-specific safety requirements from the SPT safety protocol (tender 2.2.1.5) and
// safety-critical measurement items that need an SPT safety form attached (tender 2.2.1.6 (4)).

import { ITEMS } from './estimate.js';
import { scheduleA } from './execution.js';

// item id pattern → [requirement, safety-critical?]
const RULES = [
  [/^ew_|^rock|^refill|^shoring/, 'Deep trench excavation: shoring / strutting beyond 1.5 m depth, barricading and night lighting', true],
  [/^rock_bl/, 'Controlled blasting: licensed blaster, warning signals and exclusion zone', true],
  [/^mh_|^swg/, 'Confined space entry: gas test, entry permit, ventilation and standby person at the manhole', true],
  [/^vc_/, 'Work inside valve chambers: confined space entry permit and ventilation', true],
  [/^bt_cut|^cc_cut|^wbm_cut|^barric/, 'Road cutting: traffic diversion, signage, barricading and flagmen', false],
  [/^low_|^lay_|^jnt_/, 'Lowering of pipes: crane / chain-pulley inspection and tag lines', false],
  [/^bail/, 'Dewatering: electrical safety (ELCB) for pumps and discharge away from the road', false],
];

export function safetyRequirements(p) {
  const ids = new Set(scheduleA(p).map((r) => r.item));
  const out = [['All works', 'PPE for all workers (helmet, reflective jacket, safety shoes, gloves) and emergency contacts displayed at site']];
  RULES.forEach(([re, t]) => { const hit = [...ids].filter((i) => re.test(i)); if (hit.length) out.push([hit.map((i) => ITEMS[i].n.split(/[,(]/)[0]).slice(0, 2).join('; '), t]); });
  return out;
}

// is this item safety-critical (needs the related SPT safety form with the measurement)?
export function safetyCritical(item, m) {
  const r = RULES.find(([re, , c]) => c && re.test(item));
  if (!r) return null;
  if (/^ew_/.test(item) && m && +m.D && +m.D <= 1.5) return null; // shallow trench
  return r[1];
}
