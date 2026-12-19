// Records proposal modifications made by different officers.
// Stores previous values, updated values, officer details,
// approval actions, remarks and timestamps.

const HISTORY_FIELDS = new Set([
  'changeHistory',
  'hist',
  'revs',
  'rateHistory',
  'revised',
  'workReportUpload',
]);

const LABELS = {
  name: 'Name of work',
  proposalType: 'Proposal type',
  just: 'Reference',
  workReport: 'Work report',
  workReportAttachments: 'Work report attachments',
  lines: 'Estimate items',
  desc: 'Description',
  snap: 'Rate snapshot',
  r: 'Rate',
  q: 'Quantity',
  item: 'Item code',
  size: 'Size',
  N: 'Quantity input',
  L: 'Length',
  B: 'Breadth',
  D: 'Depth',
  step: 'Approval step',
  toReview: 'TO review',
  returned: 'Returned for correction',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  fcn: 'Finance concurrence number',
  bhead: 'Budget head',
  asNo: 'Administrative sanction number',
  tsNo: 'Technical sanction number',
  loa: 'LOA / Work Order',
  tender: 'Tender',
  agr: 'Agreement',
  supp: 'Supplemental agreements',
  exec: 'Execution',
  gis: 'GIS',
  docs: 'Document checklist',
  docNames: 'Attached documents',
};


// Convert field names into readable labels.

const labelFor = (key) =>
  LABELS[key] ||
  key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (first) => first.toUpperCase());


// Identify estimate rows using their unique IDs.

function indexLines(rows) {
  const keyed = new Map(
    rows.map((row) => [row?.uid, row])
  );

  return keyed.has(undefined) ||
    keyed.has(null) ||
    keyed.size !== rows.length
    ? null
    : keyed;
}


// Compare previous and updated proposal values.

function differences(before, after, path, changes) {
  if (Object.is(before, after)) return;

  // Compare array values.
  if (Array.isArray(before) && Array.isArray(after)) {
    const oldRows = indexLines(before);
    const newRows = indexLines(after);

    if (oldRows && newRows) {
      const ids = new Set([
        ...oldRows.keys(),
        ...newRows.keys(),
      ]);

      for (const id of ids) {
        const oldRow = oldRows.get(id);
        const newRow = newRows.get(id);

        const row = newRow || oldRow;

        const description =
          row?.desc || row?.item;

        const rowLabel = description
          ? description + ' (Row ' + id + ')'
          : 'Row ' + id;

        differences(
          oldRow,
          newRow,
          [...path, rowLabel],
          changes
        );
      }

      return;
    }

    for (
      let i = 0;
      i < Math.max(before.length, after.length);
      i++
    ) {
      differences(
        before[i],
        after[i],
        [...path, 'Entry ' + (i + 1)],
        changes
      );
    }

    return;
  }

  // Compare object values.
  if (
    before &&
    after &&
    typeof before === 'object' &&
    typeof after === 'object' &&
    !Array.isArray(before) &&
    !Array.isArray(after)
  ) {
    const keys = new Set([
      ...Object.keys(before),
      ...Object.keys(after),
    ]);

    for (const key of keys) {
      if (!path.length && HISTORY_FIELDS.has(key)) {
        continue;
      }

      differences(
        before[key],
        after[key],
        [...path, labelFor(key)],
        changes
      );
    }

    return;
  }

  // Store modified values.
  changes.push({
    field: path.join(' / '),
    before: before ?? null,
    after: after ?? null,
  });
}


// Record proposal changes along with officer information.

export function recordProposalChanges(previous, next, at) {
  const role = previous.role;

  if (!role) return;

  const prior = new Map(
    (previous.proposals || []).map((proposal) => [
      proposal.id,
      proposal,
    ])
  );

  for (const proposal of next.proposals || []) {
    const old = prior.get(proposal.id);

    if (!old) continue;

    const changes = [];

    differences(old, proposal, [], changes);

    // Identify newly recorded approval actions.
    const approval =
      proposal.hist?.length > (old.hist?.length || 0)
        ? proposal.hist.at(-1)
        : null;

    // Identify newly recorded rate modifications.
    const rateChange =
      proposal.rateHistory?.length >
      (old.rateHistory?.length || 0)
        ? proposal.rateHistory.at(-1)
        : null;

    // Prevent unnecessary or duplicate history entries.
    if (!changes.length && !approval && !rateChange) {
      continue;
    }

    const officer =
      approval?.by ||
      rateChange?.by ||
      role;

    if (!Array.isArray(proposal.changeHistory)) {
      proposal.changeHistory = [];
    }

    // Save the history entry.
    proposal.changeHistory.push({
      at,

      role: officer,

      // Clearly identify simulated approvals.
      simulatedBy:
        officer !== role ? role : null,

      user: previous.session?.user || '',

      action:
        approval?.act ||
        (rateChange
          ? 'Rate revised'
          : 'Proposal updated'),

      reason:
        approval?.rem ||
        rateChange?.reason ||
        '',

      changes,
    });
  }
}