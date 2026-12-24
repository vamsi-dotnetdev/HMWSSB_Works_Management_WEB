import { ITEMS } from './estimate.js';

// Not compared: kept as separate histories, or used only inside the system.
const SKIP = new Set([
  'changeHistory', 'hist', 'revs', 'rateHistory', 'revised', 'workReportUpload',
  'uid', 'snap', 'step', 'toReview', 'returned', 'withdrawn', 'rejected', 'ver', 'docs', 'manual',
]);

const LABELS = {
  name: 'Name of work',
  proposalType: 'Proposal type',
  head: 'Head of works',
  type: 'Type of work',
  mcc: 'MCC / Non-MCC reference',
  just: 'Reference',
  sor: 'SoR year',
  month: 'Monthly rates of',
  pd: 'Price date',
  workReport: 'Work report',
  workReportAttachments: 'Work report attachments',
  lines: 'Estimate items',
  desc: 'Description',
  item: 'Item',
  size: 'Size',
  N: 'Quantity',
  L: 'Length',
  B: 'Breadth',
  D: 'Depth',
  fcn: 'Finance concurrence number',
  bhead: 'Budget head',
  asNo: 'Administrative sanction number',
  tsNo: 'Technical sanction number',
  tsBy: 'Technical sanction by',
  loa: 'LOA / Work Order',
  tender: 'Tender',
  tpl: 'Template',
  notice: 'Notice no.',
  eproc: 'e-procurement reference',
  pub: 'Publish date',
  due: 'Bid due date',
  doc: 'Tender document',
  bids: 'Bids',
  ls: 'Lump-sum entries',
  stat: 'Statutory additions',
  p: 'Percentage',
  on: 'Included',
  n: 'Name',
  a: 'Amount',
  q: 'Quantity',
  ref: 'Bid reference no.',
  gst: 'GST no.',
  agr: 'Agreement',
  no: 'Number',
  dt: 'Date',
  months: 'Completion period (months)',
  supp: 'Supplemental agreements',
  exec: 'Execution',
  gis: 'GIS map',
  pts: 'Route points',
  assets: 'Valves, manholes and other assets',
  docNames: 'Attached documents',
};

const isObj = (v) => !!v && typeof v === 'object';

const labelFor = (key) =>
  LABELS[key] ||
  key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

// name of one row of a list: estimate item, bidder, statutory addition, or its position
function rowName(row, i, inTender) {
  if (row?.item) {
    const size = row.size && row.size !== '—' ? ' – ' + row.size : '';
    return (ITEMS[row.item]?.n || row.item) + size + ' (line ' + (i + 1) + ')';
  }
  if (row?.n && (inTender || row.k)) return row.n;
  return 'Entry ' + (i + 1);
}

// the value that identifies a row, so an added or removed row does not shift the others
const rowKey = (row, inTender) => row?.uid || row?.k || (inTender && row?.n) || null;

function indexRows(rows, inTender) {
  const keyed = new Map(rows.map((row) => [rowKey(row, inTender), row]));
  return keyed.has(null) || keyed.size !== rows.length ? null : keyed;
}

const show = (v) => (v === true ? 'Yes' : v === false ? 'No' : v ?? null);

// Compare previous and updated values and list every simple value that changed.
function differences(before, after, path, changes) {
  if (Object.is(before, after)) return;

  const inTender = path[0] === LABELS.tender;

  if (Array.isArray(before) || Array.isArray(after)) {
    const a = Array.isArray(before) ? before : [];
    const b = Array.isArray(after) ? after : [];

    // map coordinates are not readable: record only the number of points / assets
    if (path[0] === LABELS.gis) {
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        changes.push({ field: path.join(' / '), before: a.length + ' marked', after: b.length + ' marked' });
      }
      return;
    }

    const oldRows = indexRows(a, inTender);
    const newRows = indexRows(b, inTender);

    if (oldRows && newRows) {
      [...new Set([...oldRows.keys(), ...newRows.keys()])].forEach((id, i) => {
        const o = oldRows.get(id);
        const n = newRows.get(id);
        const field = [...path, rowName(n || o, i, inTender)];
        if (o && n) differences(o, n, field, changes);
        else changes.push({ field: field.join(' / '), before: o ? 'In the list' : null, after: n ? 'Added' : 'Removed' });
      });
      return;
    }

    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      differences(a[i], b[i], [...path, 'Entry ' + (i + 1)], changes);
    }
    return;
  }

  // one side may be empty (for example when the agreement is added): its fields are still listed one by one
  if (isObj(before) || isObj(after)) {
    const a = isObj(before) ? before : {};
    const b = isObj(after) ? after : {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (SKIP.has(key)) continue;
      if (inTender && key === 'a') continue; // agency ID, the name is already shown
      differences(a[key], b[key], [...path, inTender && key === 'q' ? 'Quoted %' : labelFor(key)], changes);
    }
    return;
  }

  if (String(before ?? '') === String(after ?? '')) return;
  changes.push({ field: path.join(' / '), before: show(before), after: show(after) });
}

const MERGE_MS = 10 * 60 * 1000;

// Changes typed one after another by the same officer become one entry:
// the first old value and the last new value of each field are kept.
function mergeInto(last, changes, at) {
  const byField = new Map(last.changes.map((c) => [c.field, c]));
  for (const c of changes) {
    const old = byField.get(c.field);
    byField.set(c.field, old ? { ...old, after: c.after } : c);
  }
  last.changes = [...byField.values()].filter((c) => String(c.before ?? '') !== String(c.after ?? '') && !(c.before == null && c.after === 'Removed'));
  last.at = at;
}

// Record proposal changes along with officer information.
export function recordProposalChanges(previous, next, at) {
  const role = previous.role;
  if (!role) return;

  const prior = new Map((previous.proposals || []).map((p) => [p.id, p]));

  for (const proposal of next.proposals || []) {
    const old = prior.get(proposal.id);
    if (!old) continue;

    const changes = [];
    differences(old, proposal, [], changes);

    // newly recorded approval action and rate modification
    const approval = proposal.hist?.length > (old.hist?.length || 0) ? proposal.hist.at(-1) : null;
    const rate = proposal.rateHistory?.length > (old.rateHistory?.length || 0) ? proposal.rateHistory.at(-1) : null;

    if (rate) changes.push({ field: rate.item + ' / Rate (₹)', before: [].concat(rate.before).join(', '), after: rate.after });
    if (!changes.length && !approval) continue;

    if (!Array.isArray(proposal.changeHistory)) proposal.changeHistory = [];

    const officer = approval?.by || rate?.by || role;
    const user = previous.session?.user || '';
    const action = approval?.act || (rate ? 'Rate revised' : 'Proposal updated');

    const last = proposal.changeHistory.at(-1);
    if (
      action === 'Proposal updated' && last?.action === action &&
      last.role === officer && last.user === user && new Date(at) - new Date(last.at) < MERGE_MS
    ) {
      mergeInto(last, changes, at);
      if (!last.changes.length) proposal.changeHistory.pop();
      continue;
    }

    proposal.changeHistory.push({
      at,
      role: officer,
      simulatedBy: officer !== role ? role : null, // clearly identify simulated approvals
      user,
      action,
      reason: approval?.rem || rate?.reason || '',
      changes,
    });
  }
}