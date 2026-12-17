// Notification centre (demo): pending items, overdue approvals, BG validity, hazards, published rates

import { pendingFor, stepRole, isPending } from './workflow.js';
import { execPending, openHazards, deviationRows } from './execution.js';
import { STEPS, DOCS } from './constants.js';
import { gisLen } from './estimate.js';
import { TIME0 } from './masters.js';

// roles the logged-in user acts for today (own role + active delegations to it)
export function rolesFor(S) {
  const t = new Date().toISOString().slice(0, 10);
  return [S.role, ...(S.delegations || []).filter((d) => d.to === S.role && d.fromDate <= t && (!d.toDate || d.toDate >= t)).map((d) => d.from)];
}

const daysSince = (at) => Math.max(0, Math.round((Date.now() - new Date(String(at).replace(' ', 'T'))) / 864e5));

export function notifications(S) {
  const roles = rolesFor(S); const out = [];
  const limits = S.timeLimits || TIME0;
  // Match the mandatory-document checks in the proposal checklist.
const missingDocs = (p) =>
  DOCS.filter(([, required, source], i) => {
    if (!required || source === 'auto') return false;

    if (source === 'gis') {
      return gisLen(p.gis?.pts || []) <= 0;
    }

    if (source === 'lead') {
      return !p.leadSigned;
    }

    return !p.docs?.[i];
  }).map((d) => d[0]);

if (roles.includes('Manager')) {
  // Current draft
  if (S.draft) {
    const missing = missingDocs(S.draft);

    if (missing.length) {
      out.push({
        id: 'missing-docs:draft:' + missing.join('|'),
        kind: 'Documents',
        text:
          'Draft estimate – missing mandatory documents: ' +
          missing.join(', '),
          go: 'estimate',
          estOpen: null,
          estStep: 7,
      });
    }
  }

  // Returned or withdrawn proposals
  S.proposals
    .filter(
      (p) =>
        p.step === 0 &&
        !p.rejected &&
        !p.sample &&
        (p.returned || p.withdrawn)
    )
    .forEach((p) => {
      const missing = missingDocs(p);

      if (missing.length) {
        out.push({
          id: 'missing-docs:' + p.id + ':' + missing.join('|'),
          kind: 'Documents',
          text:
            p.id +
            ' – missing mandatory documents: ' +
            missing.join(', '),
            go: 'estimate',
            sel: p.id,
            estOpen: p.id,
            estStep: 7,
        });
      }
    });
}
  roles.forEach((r) => {
    pendingFor(S.proposals, r).forEach((p) => {
      const last = p.hist[p.hist.length - 1]; const d = last ? daysSince(last.at) : 0; const lim = limits[p.step] || 3;
      out.push({ id: 'p:' + p.id + ':' + p.step + ':' + r, kind: d > lim ? 'Overdue' : 'Approval', text: `${p.id} – ${r === 'TO' ? 'TO review · item rates' : STEPS[p.step].t}${d > lim ? ` (${d} days, limit ${lim})` : ''}${r !== S.role ? ' · delegated from ' + r : ''}`, go: 'workflow', sel: p.id });
    });
    execPending(S.proposals, r).forEach((x) => out.push({ id: 'e:' + x.p.id + ':' + x.label, kind: 'Execution', text: `${x.p.id} – ${x.label}`, go: /bill/i.test(x.label) ? 'bills' : /EOAT/.test(x.label) ? 'eoat' : /Deviation/.test(x.label) ? 'deviation' : 'embook', exec: x.p.id }));
  });
  // overdue approvals for senior officers' oversight
  if (['GM', 'CGM', 'Director', 'MD'].includes(S.role)) {
    S.proposals.filter((p) => !p.sample && isPending(p)).forEach((p) => {
      const last = p.hist[p.hist.length - 1]; const d = last ? daysSince(last.at) : 0; const lim = limits[p.step] || 3;
      if (d > lim && !roles.includes(stepRole(p, p.step))) out.push({ id: 'o:' + p.id + ':' + p.step, kind: 'Overdue', text: `${p.id} pending with ${stepRole(p, p.step)} for ${d} days (limit ${lim})`, go: 'workflow', sel: p.id });
    });
  }
  S.proposals.filter((p) => p.exec).forEach((p) => {
    const e = p.exec;
    // Deviations exceeding 10% that still need a statement.
if (
  roles.includes('Manager') &&
  !e.closed &&
  e.emb?.step >= 3 &&
  e.dev?.step === 0
) {
  const flagged = deviationRows(p).filter((r) => r.flag);

  if (flagged.length) {
    const signature = flagged
      .map((r) => r.key + ':' + r.total)
      .sort()
      .join('|');

    out.push({
      id: 'unresolved-deviation:' + p.id + ':' + signature,
      kind: 'Deviation',
      text:
        p.id +
        ' – ' +
        flagged.length +
        ' item(s) exceed 10% deviation; prepare the deviation statement.',
      go: 'deviation',
      exec: p.id,
    });
  }
}

// Open safety incidents.
if (['Manager', 'DGM', 'GM', 'SPT'].includes(S.role)) {
  (e.safety?.incidents || [])
    .filter((i) => i.status === 'Open')
    .forEach((i) => {
      out.push({
        id: 'incident:' + p.id + ':' + i.id,
        kind: 'Safety',
        text: `${p.id} – open incident: ${i.type} – ${i.desc}`,
        go: 'safety',
        exec: p.id,
      });
    });
}
    if (e.bgValidTill && ['GM', 'Finance'].includes(S.role)) {
      const d = Math.round((new Date(e.bgValidTill) - new Date()) / 864e5);
      if (d <= 30) out.push({ id: 'bg:' + p.id, kind: 'BG alert', text: `${p.id} – bank guarantee ${d < 0 ? 'expired' : 'expires in ' + d + ' days'}`, go: 'bills', exec: p.id });
    }
    // overdue routine safety inspection (every 7 days while the work is in progress)
    if (['Manager', 'SPT', 'DGM'].includes(S.role) && e.emb && e.emb.step >= 3 && !e.closed) {
      const last = e.safety.forms.filter((f) => f.type !== 'Completion safety review').map((f) => f.at).sort().pop();
      const d = last ? Math.floor((Date.now() - new Date(String(last).replace(' ', 'T'))) / 864e5) : 999;
      if (d > 7) out.push({ id: 'si:' + p.id + ':' + d, kind: 'Safety', text: `${p.id} – routine safety inspection overdue (${d > 900 ? 'none filed' : d + ' days since last'})`, go: 'safety', exec: p.id });
    }
    // penalties proposed for non-compliant works are listed for the GM
    if (S.role === 'GM') (e.safety.penalties || []).filter((x) => !x.recovered).forEach((x) => out.push({ id: 'pn:' + x.id, kind: 'Safety', text: `${p.id} – penalty proposed: ${x.type} (₹${x.amt})`, go: 'safety', exec: p.id }));
    if (openHazards(p).length && ['Manager', 'DGM', 'GM', 'SPT'].includes(S.role)) out.push({ id: 'hz:' + p.id + ':' + openHazards(p).length, kind: 'Safety', text: `${p.id} – open hazard: ${openHazards(p)[0].hazard}`, go: 'safety', exec: p.id });
  });
  (S.events || []).forEach((ev) => out.push({ id: ev.id, kind: 'Update', text: ev.t + ' · ' + ev.at, go: 'rates' }));
  return out;
}
