// Tendering & contracts (Module I, steps 11–14): helpers shared by the BOQ & Tenders, Bids & LOA,
// Schedule A & Agreements and Agencies pages. The data itself is saved on the proposal by the
// approval actions in pages/Workflow.jsx (x.tender, x.loa, x.agr).

import { genAbs } from './estimate.js';
import { ownProposals, lowestBid, stepRole } from './workflow.js';
import { r2 } from './format.js';
import { AGENCIES } from './masters.js';

// works whose estimate is frozen by TS (step 11 onwards), newest first
export const tenderWorks = (S, from = 11) => ownProposals(S.proposals).filter((p) => !p.rejected && p.step >= from).slice().reverse();

// where a work stands in tendering, in simple words
export function tenderStage(p) {
  if (p.step === 11) return { t: 'BOQ ready – tender to be published', cls: 'warn', by: 'GM' };
  if (p.step === 12) return { t: 'Bids under evaluation', cls: 'acc', by: 'Director' };
  if (p.step === 13) return { t: (p.loa || '').startsWith('LOA') ? 'LOA issued – Schedule A pending' : 'Work Order issued – Schedule A pending', cls: 'acc', by: 'GM' };
  if (p.step === 14) return { t: 'Agreement to be signed', cls: 'warn', by: 'Manager' };
  return { t: 'Agreement concluded', cls: 'ok', by: '' };
}

// ranks bids from lowest quoted % (L1) upwards
export const rankedBids = (p) => ((p.tender && p.tender.bids) || []).slice().sort((a, b) => a.q - b.q).map((b, i) => ({ ...b, rank: 'L' + (i + 1) }));
export const ecvOf = (p) => genAbs(p).part1;
export const bidAmount = (p, q) => r2(ecvOf(p) * (1 + (+q || 0) / 100));
export const contractValue = (p) => bidAmount(p, lowestBid(p).q);

// EMD 1% of ECV; FSD 2.5% of contract value (rates as in the tender template – to be confirmed by HMWSSB)
export const securities = (p) => ({ emd: r2(ecvOf(p) * 0.01), fsd: r2(contractValue(p) * 0.025) });

export function addMonths(ymd, m) {
  if (!ymd) return '';
  const d = new Date(ymd + 'T00:00:00'); d.setMonth(d.getMonth() + (+m || 0));
  return d.toISOString().slice(0, 10);
}
export const daysTo = (ymd) => (ymd ? Math.round((new Date(ymd + 'T00:00:00') - new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00')) / 864e5) : null);

// date of an approval step from the history (the last time the step was signed)
export const stepDate = (p, s) => { const h = (p.hist || []).filter((x) => x.s === s && !/Returned|Rejected/.test(x.act)).pop(); return h ? String(h.at).slice(0, 10) : ''; };

// agency (contractor) master – kept in the saved state so new agencies can be registered
export const agenciesOf = (S) => S.agencies || AGENCIES;
export const agencyExpired = (a) => a.valid && new Date(a.valid + 'T23:59:59') < new Date();
export const agencyRenewalDue = (a) => a.valid && !agencyExpired(a) && new Date(a.valid) < new Date(Date.now() + 60 * 864e5);

export const whoHolds = (p) => stepRole(p, p.step);

// a bid belongs to an agency by its agency ID; older saves only have the name, sometimes written
// as "Bidder 1 – M/s Alpha Infra Works", so the name is matched without that prefix
export const bidName = (b) => String((b && b.n) || '').replace(/^Bidder \d+\s*[–-]\s*/, '');
export const isAgencyBid = (b, a) => !!b && !!a && (b.a ? b.a === a.id : bidName(b) === a.n);
export const agencyOfBid = (S, b) => agenciesOf(S).find((a) => isAgencyBid(b, a));
