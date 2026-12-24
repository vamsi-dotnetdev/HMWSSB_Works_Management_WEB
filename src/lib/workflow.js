// Approval workflow rules (who holds each step, status texts, submission checks)

import { blocking } from './rates.js';
import { STEPS, STATUS, STEP_VERB, DOCS } from './constants.js';
import { totalOf, genAbs, qty, gisLen } from './estimate.js';

// Signed agreement (step 15): estimates of ₹5 lakh and above are concluded by the CGM, below ₹5 lakh by the GM

export function stepRole(p, s) {
  if (s === 1 && p.toReview === 'pending') return 'TO';
  if (s === 12) return totalOf(p) > 1e6 ? 'Director' : 'GM'; // LOA by Director when ECV > ₹10 lakh
  if (s === 10) return p.tsBy || 'GM';
  return STEPS[s] ? STEPS[s].r : '';
}
export function statusOf(p) {
  if (p.rejected) return 'Rejected';
  if (p.step === 0 && p.returned) return 'Returned for correction';
  if (p.step === 0 && p.withdrawn) return 'Withdrawn for correction';
  return p.step === 1 && p.toReview === 'pending' ? 'TO review' : STATUS[p.step];
}
export function statusClass(p) {
  if (p.rejected) return 'acc';
  if (p.returned && p.step === 0) return 'warn';
  if (p.step >= 9) return 'ok';
  if (p.step === 0) return 'mute';
  return '';
}
export const isPending = (p) => !p.rejected && p.step < 15 && (p.step > 0 || p.returned || p.withdrawn);
// The Manager (Level 1) may withdraw a submitted proposal to correct it only while it is still with
// the DGM and no reviewing officer has acted on it; after that it can only be returned by an officer.
export function canWithdraw(p, role) {
  if (role !== 'Manager' || p.rejected || p.step !== 1) return false;
  const last = p.hist[p.hist.length - 1];
  return !!last && last.s === 0;
}
// Proposals created by users through the 8-step New Estimate. The seeded sample proposals (sample: true)
// stay in the state only for the execution and contract-management pages and are not shown in Module I.
export const ownProposals = (proposals) => proposals.filter((p) => !p.sample);
export const pendingFor = (proposals, role) => ownProposals(proposals).filter((p) => isPending(p) && stepRole(p, p.step) === role);
// next Proposal ID: WM/2026-27/0001, 0002, ... over the user-created proposals
export function nextProposalId(proposals) {
  const n = ownProposals(proposals).reduce((m, p) => Math.max(m, parseInt(String(p.id).slice(-4), 10) || 0), 0);
  return 'WM/2026-27/' + String(n + 1).padStart(4, '0');
}
export const stepVerb = (s) => STEP_VERB[s];
export const tplFor = (v) => (v <= 5e6 ? 'Civil works up to ₹50 lakh – percentage basis' : 'Civil works above ₹50 lakh – percentage basis');
export const noteRoute = (total) => (total > 5e7 ? 'Government (above ₹5 Cr)' : 'MD (up to ₹5 Cr)');

export function stepLabel(p, i, total) {
  if (i === 1 && p.toReview === 'pending') return 'TO Review';
  if (i === 7) return total > 5e7 ? 'Government Approval' : 'MD Approval';
  if (i === 12) {
    return total > 1e6 ? 'Tender Approval & LOA' : 'Tender Approval & Work Order';
  }
  return STEPS[i].t;
}

export const lowestBid = (p) => ((p.tender && p.tender.bids) || []).slice().sort((a, b) => a.q - b.q)[0] || { n: '', q: 0 };

// Validation before a proposal can be submitted
export function checks(p) {
  const g = genAbs(p);
  const out = [];
  out.push([p.lines.length > 0, 'Detailed estimate has items', 'Add at least one item']);
  out.push([!p.lines.some((l) => qty(l) <= 0), 'Every line has a quantity', 'Some lines have zero quantity (highlighted in the detailed estimate)']);
  const ferr = p.lines.filter((l) => l.f && l.ferr);
  out.push([!ferr.length, 'Every formula is valid', ferr.length + ' formula line(s) have errors – ' + (ferr[0] ? ferr[0].ferr : '')]);
  const pend = blocking(p);
  out.push([!pend.length, 'Every rate is from the approved Master Data / OD / quotation rates', pend.length + ' item(s) have a custom rate awaiting approval up to the ENC (Level 6)']);
  if (p.id === 'DRAFT') {
    const fields = [['head', 'Head of works'], ['type', 'Type of work'], ['just', 'Reference'], ['sor', 'SoR year'], ['month', 'Monthly rates of']];
    if (p.sor === '2026-27') fields.push(['wz', 'Wage zone']);
    const missing = fields.filter(([key]) => !String(p[key] || '').trim()).map(([, label]) => label);
    out.push([!missing.length, 'Required work details filled', 'Complete Work Details: ' + missing.join(', ')]);
  }
  out.push([!!p.pd, 'Price date of the rates recorded', 'Enter the price date (step 1 – Work details)']);
  out.push([gisLen(p.gis.pts) > 0, 'GIS layout plan drawn', 'Draw the pipeline on the GIS map (GIS Site Map)']);
  if (p.id === 'DRAFT' || p.toReview) out.push([!!p.proposalType, 'Proposal Type selected', 'Choose a Proposal Type']);
  DOCS.forEach((d, i) => { if (d[1] && !d[2]) out.push([!!p.docs[i], d[0] + ' attached', d[0] + ' is mandatory and missing']); });
  out.push([p.stat.find((s) => s.k === 'gst').p === 18, 'GST as per master (18%)', 'GST rate differs from master – justification needed']);
  out.push([!!p.name.trim() && !!p.mcc.trim(), 'Name of work and MCC reference filled', 'Name of work / MCC reference missing']);
  return { list: out, ok: out.every((x) => x[0]), g };
}