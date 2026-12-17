// Estimate revisions (tender 2.1.3.2 / 2.1.5 item 10: traceable approval workflow with an audit trail).
//
// Every time the Manager submits or re-submits a proposal, a small copy ("snapshot") of the abstract
// estimate is saved on the proposal in p.revs. When an officer returns a proposal for correction and
// the Manager changes the estimate, the approvers can see exactly what changed between two revisions:
// items added, items removed, and items whose quantity or rate changed.

import { genAbs, sizeTxt } from './estimate.js';

const rowKey = (r) => r.item + '|' + (r.size || '') + '|' + (r.ang || '');
const rowLabel = (r) => (r.it ? r.it.n : r.item) + (r.it && sizeTxt(r.it, r) ? ' – ' + sizeTxt(r.it, r) : '');

// Make the snapshot saved at a submission. `rev` is the revision number (1 = first submission).
export function snapshotOf(p, rev, by, at) {
  const g = genAbs(p);
  return {
    rev, by, at,
    total: g.total,
    part1: g.part1,
    rows: g.rows.map((r) => ({ k: rowKey(r), label: rowLabel(r), u: r.it ? r.it.u : '', q: r.q, rate: r.rate, amt: r.amt })),
  };
}

// Compare two snapshots and list the differences, item by item.
export function compareRevisions(older, newer) {
  const before = new Map(older.rows.map((r) => [r.k, r]));
  const after = new Map(newer.rows.map((r) => [r.k, r]));
  const changes = [];
  after.forEach((r, k) => {
    const o = before.get(k);
    if (!o) changes.push({ type: 'Added', label: r.label, u: r.u, qOld: 0, qNew: r.q, rateOld: null, rateNew: r.rate, amtOld: 0, amtNew: r.amt });
    else if (o.q !== r.q || o.rate !== r.rate) changes.push({ type: o.rate !== r.rate && o.q === r.q ? 'Rate changed' : 'Quantity changed', label: r.label, u: r.u, qOld: o.q, qNew: r.q, rateOld: o.rate, rateNew: r.rate, amtOld: o.amt, amtNew: r.amt });
  });
  before.forEach((o, k) => {
    if (!after.has(k)) changes.push({ type: 'Removed', label: o.label, u: o.u, qOld: o.q, qNew: 0, rateOld: o.rate, rateNew: null, amtOld: o.amt, amtNew: 0 });
  });
  return { changes, totalOld: older.total, totalNew: newer.total, diff: newer.total - older.total };
}
