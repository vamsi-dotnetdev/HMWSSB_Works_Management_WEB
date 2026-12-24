import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { Field, Select } from '../../components/common.jsx';
import { STEPS, TEMPLATES } from '../../lib/constants.js';
import { genAbs, gisLen, totalOf, ITEMS, lineKey,rateOf, sizeTxt, snapOf,} from '../../lib/estimate.js';
import { stepRole, statusOf, pendingFor, ownProposals, stepVerb, stepLabel, tplFor, lowestBid, checks, canWithdraw,} from '../../lib/workflow.js';
import { inr, rs, amt, now, today,} from '../../lib/format.js';
import { pct4, pctText } from '../../lib/tenderCalc.js';
import ApprovalHistory from './ApprovalHistory.jsx';
import VisibilityCertificate from './VisibilityCertificate.jsx';
import SignBox from '../../components/SignBox.jsx';
import { snapshotOf, compareRevisions,} from '../../lib/revisions.js';
import { Block, Btn, H1, H2, H3, Inp, Lbl, Lnk, P, Section, TBody, THead, Tag, Tbl, Td, TextArea, Th, Tr,} from '../../components/ui/index.jsx';
// Tender bidders.

const NEW_BIDS = [
  {
    n: 'M/s Alpha Infra Works',
    a: 'AG-0141',
    q: -3.1,
  },
  {
    n: 'M/s Beta Pipeline Contractors',
    a: 'AG-0177',
    q: 1.2,
  },
  {
    n: 'M/s Gamma Civil Engineers',
    a: 'AG-0203',
    q: -0.8,
  },
];


// Tender draft details.

function tenderDraft(p, g, f) {
  const tpl = f.tpl || tplFor(g.total);

  return {
    tpl,

    notice:
      f.notice ??
      'e-Tender No. ' +
        (40 + p.hist.length) +
        '/HMWSSB/2026-27',

    eproc:
      f.eproc ??
      'TS-EPROC-2026-' +
        (5000 + p.hist.length),

    pub: f.pub ?? '',
    due: f.due ?? '',

    doc:
      f.doc ??
      `${tpl}

Name of work: ${p.name}
Proposal ID: ${p.id} · AS ${p.asNo || ''} · TS ${p.tsNo || ''}
Estimated contract value (ECV): ${rs(g.part1)}
Period of completion: 6 months
EMD: 1% of ECV · FSD: 2.5% · Defect liability period: 24 months
BOQ: ${g.rows.length} items as per the technically sanctioned estimate (attached).
Eligibility: registered contractors of the appropriate class with HMWSSB / Govt of Telangana.
Price adjustment: ${
        g.part1 >= 5e6
          ? 'applicable if the agreement period is 18 months or more'
          : 'not applicable (below ₹50 lakh)'
      }.`,
  };
}


// Approval step forms.

function StepForm({
  p,
  g,
  s,
  f,
  setF,
  setModal,
  updP,
}) {
  const { update } = useStore();

  const pageLink = (v, label) => (
    <Lnk
      className="btn sm"
      href={'#' + v}
      onClick={() =>
        update((x) => {
          x.tSel = p.id;
        })
      }
    >
      {label} →
    </Lnk>
  );

  // CDC review.

   if (s === 5) {
    return (
      <>
        <Block className="note i">
          CDC views the proposal on the GIS layer:{' '}
          {inr(gisLen(p.gis.pts), 0)} m of pipeline
          mapped, {p.gis.assets.length} point assets.
          Overlaps with existing assets and repeat-repair
          hotspots are shown on the same map.
        </Block>
        <VisibilityCertificate p={p} />
      </>
    );
  }

  // Finance review.

  if (s === 6) {
    return (
      <>
        <div className="grid g2">
          <Field label="Budget head">
            <Select
              value={
                f.bhead ||
                'Capital works – Projects 2026-27'
              }
              onChange={(v) =>
                setF({ ...f, bhead: v })
              }
              options={[
                'Capital works – Projects 2026-27',
                'O&M – Distribution network 2026-27',
                'Transmission mains 2026-27',
              ]}
            />
          </Field>

          <Field label="Available under head">
            <Inp
              type="text"
              value="₹42.60 Cr"
              disabled
            />
          </Field>
        </div>

        <Block className="note ok">
          Budget available is more than the
          estimate of {amt(g.total)}. On FCN the
          amount is earmarked against this head.
        </Block>
      </>
    );
  }

  // MD / Government approval.

  if (s === 7) {
    return g.total > 5e7 ? (
      <>
        <Field label="Government order / letter reference">
          <Inp
            type="text"
            value={
              f.goRef ??
              'G.O.Rt.No. ___ MA&UD, dated ___'
            }
            onChange={(e) =>
              setF({
                ...f,
                goRef: e.target.value,
              })
            }
          />
        </Field>

        <Block className="note">
          Value above ₹5 Cr – the note goes to
          Government; upload the order to proceed.
        </Block>
      </>
    ) : (
      <Block className="note i">
        Value up to ₹5 Cr – administrative note
        approved by the Managing Director.
      </Block>
    );
  }

  // Technical sanction.

  if (s === 10) {
    return (
      <>
        <Field label="TS accorded by (as per delegation of powers)">
          <Select
            id="tsBy"
            value={
              f.tsBy ||
              p.tsBy ||
              (g.total > 2e7 ? 'CGM' : 'GM')
            }
            onChange={(v) =>
              setF({ ...f, tsBy: v })
            }
            options={['GM', 'CGM', 'Director']}
          />
        </Field>

        <Block className="note i">
          On TS the estimate is frozen (version locked)
          and becomes the basis for the BOQ.
          Value limits for GM / CGM / Director
          to be confirmed by HMWSSB.
        </Block>
      </>
    );
  }

  // BOQ and tender.

  if (s === 11) {
    const t = tenderDraft(p, g, f);

    return (
      <>
        <Field label="Tender document template">
          <Select
            id="tpl"
            value={t.tpl}
            onChange={(v) =>
              setF({ ...f, tpl: v })
            }
            options={TEMPLATES}
          />
        </Field>

        <P className="small">
          BOQ: {g.rows.length} items, ECV{' '}
          {rs(g.part1)} (Part I).{' '}

          <Btn
            className="btn sm"
            onClick={() =>
              setModal({
                kind: 'boq',
                pid: p.id,
              })
            }
          >
            Preview BOQ
          </Btn>{' '}

          {pageLink('tenders', 'BOQ & Tenders')}
        </P>

        <div className="grid g2">
          <Field label="Tender notice no.">
            <Inp
              type="text"
              value={t.notice}
              onChange={(e) =>
                setF({
                  ...f,
                  notice: e.target.value,
                })
              }
            />
          </Field>

          <Field label="e-procurement reference">
            <Inp
              type="text"
              value={t.eproc}
              onChange={(e) =>
                setF({
                  ...f,
                  eproc: e.target.value,
                })
              }
            />
          </Field>

          <Field label="Publish date">
            <Inp
              type="date"
              value={t.pub}
              onChange={(e) =>
                setF({
                  ...f,
                  pub: e.target.value,
                })
              }
            />
          </Field>

          <Field label="Bid due date">
            <Inp
              type="date"
              value={t.due}
              onChange={(e) =>
                setF({
                  ...f,
                  due: e.target.value,
                })
              }
            />
          </Field>
        </div>

        <Field
          label="Tender document (auto-filled from the template – edit to finalise)"
          style={{ marginTop: 10 }}
        >
          <TextArea
            rows={8}
            id="tenderDoc"
            value={t.doc}
            onChange={(e) =>
              setF({
                ...f,
                doc: e.target.value,
              })
            }
          />
        </Field>
      </>
    );
  }

  // Tender approval.

  if (s === 12) {
    const t = p.tender || {};
    const bids = t.bids || [];
    const l1 = lowestBid(p);

    return (
      <>
        <P className="small">
          {t.notice} · {t.tpl}

          {t.eproc ? ' · ' + t.eproc : ''}
          {t.pub ? ' · published ' + t.pub : ''}
          {t.due ? ' · bids due ' + t.due : ''}
        </P>

        <div className="scroll">
          <Tbl>
            <THead>
              <Tr>
                <Th>Bidder</Th>

                <Th className="n">
                  Quoted % (– below / + above ECV)
                </Th>
              </Tr>
            </THead>

            <TBody>
              {bids.map((b, i) => (
                <Tr key={i}>
                  <Td>
                    {b.n}{' '}

                    {b.n === l1.n && (
                      <Tag className="tag ok">
                        L1
                      </Tag>
                    )}
                  </Td>

                  <Td className="n">
                    <Inp
                      type="number"
                      step="0.01"
                      value={pct4(b.q)}
                      onChange={(e) =>
                        updP((x) => {
                          x.tender.bids[i].q =
                            +e.target.value;
                        })
                      }
                      style={{
                        width: 100,
                        textAlign: 'right',
                      }}
                    />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Tbl>
        </div>

        <P
          className="small"
          style={{ marginTop: 6 }}
        >
          To add or remove bidders from the agency
          master, use{' '}
          {pageLink('bids', 'Bids & LOA')}
        </P>

        <Block className="note i">
          Successful agency: <b>{l1.n}</b> at{' '}
          {pctText(l1.q)} · Contract value{' '}
          {rs(g.part1 * (1 + l1.q / 100))}.{' '}

          {g.total > 1e6
            ? 'ECV above ₹10 lakh – LOA issued by the Director.'
            : 'Work Order issued by the tender calling authority.'}
        </Block>
      </>
    );
  }

  // Schedule A.

  if (s === 13) {
    return (
      <P>
        Schedule A is generated from the approved
        BOQ at the accepted tender percentage.{' '}

        <Btn
          className="btn sm"
          onClick={() =>
            setModal({
              kind: 'sa',
              pid: p.id,
            })
          }
        >
          Preview Schedule A
        </Btn>{' '}

        {pageLink(
          'agreements',
          'Schedule A & Agreements'
        )}
      </P>
    );
  }

  // Agreement.

  if (s === 14) {
    return (
      <div className="grid g2">
        <Field label="Agreement no.">
          <Inp
            type="text"
            id="agNo"
            value={
              f.agNo ?? 'Agt. No. 30/2026-27'
            }
            onChange={(e) =>
              setF({
                ...f,
                agNo: e.target.value,
              })
            }
          />
        </Field>

        <Field label="Completion period (months)">
          <Inp
            type="number"
            id="agM"
            value={f.agM ?? 6}
            onChange={(e) =>
              setF({
                ...f,
                agM: e.target.value,
              })
            }
          />
        </Field>

        <Field label="EMD / FSD / BG details">
          <Inp
            type="text"
            defaultValue="EMD 1% · FSD 2.5% · BG valid 30 months"
          />
        </Field>

        <Field label="Signed agreement (PDF)">
          <Inp type="file" id="agFile" />
        </Field>
      </div>
    );
  }

  return null;
}


// Estimate revisions.

function Revisions({ p }) {
  const revs = p.revs || [];
  const [pick, setPick] = useState(null);

  if (revs.length < 2) {
    return revs.length ? (
      <Block
        className="card w"
        style={{ marginTop: 12 }}
      >
        <H3>Estimate revisions</H3>

        <P
          className="small"
          style={{ margin: 0 }}
        >
          Revision 1 submitted {revs[0].at} –{' '}
          {rs(revs[0].total)}. A new revision is
          recorded each time the proposal is
          corrected and re-submitted.
        </P>
      </Block>
    ) : null;
  }

  const i =
    pick == null
      ? revs.length - 1
      : pick;

  const cmp = compareRevisions(
    revs[i - 1],
    revs[i]
  );

  return (
    <Block
      className="card w"
      style={{ marginTop: 12 }}
    >
      <H3>Estimate revisions</H3>

      <Block
        className="row"
        style={{ alignItems: 'center' }}
      >
        {revs.slice(1).map((r, j) => (
          <Btn
            key={r.rev}
            className={
              'btn sm' +
              (j + 1 === i ? ' a' : '')
            }
            onClick={() => setPick(j + 1)}
          >
            R{revs[j].rev} → R{r.rev}
          </Btn>
        ))}
      </Block>

      <P className="small">
        Revision {revs[i - 1].rev} (
        {revs[i - 1].at}): {rs(cmp.totalOld)}
        {' → '}
        Revision {revs[i].rev} (
        {revs[i].at}):{' '}

        <b>{rs(cmp.totalNew)}</b>

        {' ('}
        {cmp.diff >= 0 ? '+' : '−'}
        {rs(Math.abs(cmp.diff))}
        {')'}
      </P>

      {cmp.changes.length ? (
        <div className="scroll">
          <Tbl>
            <THead>
              <Tr>
                <Th>Change</Th>
                <Th>Item</Th>
                <Th className="n">Qty before</Th>
                <Th className="n">Qty after</Th>
                <Th className="n">Amount before</Th>
                <Th className="n">Amount after</Th>
              </Tr>
            </THead>

            <TBody>
              {cmp.changes.map((c, k) => (
                <Tr key={k}>
                  <Td>
                    <Tag
                      className={
                        'tag ' +
                        (c.type === 'Added'
                          ? 'ok'
                          : c.type === 'Removed'
                            ? 'warn'
                            : 'acc')
                      }
                    >
                      {c.type}
                    </Tag>
                  </Td>

                  <Td>{c.label}</Td>

                  <Td className="n">
                    {inr(c.qOld, 3)}
                  </Td>

                  <Td className="n">
                    {inr(c.qNew, 3)}
                  </Td>

                  <Td className="n">
                    {inr(c.amtOld)}
                  </Td>

                  <Td className="n">
                    {inr(c.amtNew)}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Tbl>
        </div>
      ) : (
        <P className="small">
          No item changed between these revisions
          (only documents, remarks or lump sums).
        </P>
      )}
    </Block>
  );
}


// Supplemental agreements.

function SuppAgreements({ p }) {
  const { S, update, toast } = useStore();

  const [f, setF] = useState({
    no: '',
    date: new Date().toISOString().slice(0, 10),
    val: '',
    reason: '',
    file: '',
  });

  const list = p.supp || [];

  const ok =
    f.no.trim() &&
    f.reason.trim() &&
    f.file;

  const add = () => {
    update((s) => {
      const x = s.proposals.find(
        (y) => y.id === p.id
      );

      x.supp = [
        ...(x.supp || []),
        {
          ...f,
          val: +f.val || 0,
          by: S.role,
          at: new Date()
            .toISOString()
            .slice(0, 16)
            .replace('T', ' '),
        },
      ];
    });

    toast('Supplemental agreement uploaded');

    setF({
      no: '',
      date: f.date,
      val: '',
      reason: '',
      file: '',
    });
  };

  return (
    <div
      style={{
        marginTop: 16,
        borderTop: '1px solid var(--line)',
        paddingTop: 12,
      }}
    >
      <H3>Supplemental agreements</H3>

      {list.length ? (
        <Tbl>
          <THead>
            <Tr>
              <Th>No.</Th>
              <Th>Date</Th>
              <Th className="n">Value (₹)</Th>
              <Th>Reason</Th>
              <Th>Signed copy</Th>
            </Tr>
          </THead>

          <TBody>
            {list.map((x, i) => (
              <Tr key={i}>
                <Td>{x.no}</Td>
                <Td>{x.date}</Td>

                <Td className="n">
                  {inr(x.val, 0)}
                </Td>

                <Td>{x.reason}</Td>
                <Td className="small">{x.file}</Td>
              </Tr>
            ))}
          </TBody>
        </Tbl>
      ) : (
        <P className="small">
          No supplemental agreement yet.
        </P>
      )}

      <div
        className="grid g2"
        style={{ marginTop: 8 }}
      >
        <Field label="Supplemental agreement no.">
          <Inp
            type="text"
            value={f.no}
            onChange={(e) =>
              setF({
                ...f,
                no: e.target.value,
              })
            }
            placeholder="e.g. SA-1 to Agt. No. 30/2026-27"
          />
        </Field>

        <Field label="Date">
          <Inp
            type="date"
            value={f.date}
            onChange={(e) =>
              setF({
                ...f,
                date: e.target.value,
              })
            }
          />
        </Field>

        <Field label="Value of supplemental items (₹)">
          <Inp
            type="number"
            value={f.val}
            onChange={(e) =>
              setF({
                ...f,
                val: e.target.value,
              })
            }
          />
        </Field>

        <Field label="Reason">
          <Inp
            type="text"
            value={f.reason}
            onChange={(e) =>
              setF({
                ...f,
                reason: e.target.value,
              })
            }
            placeholder="e.g. Supplemental items as per approved deviation"
          />
        </Field>
      </div>

      <Block
        className="row"
        style={{
          marginTop: 8,
          gap: 8,
        }}
      >
        <label
          className="btn sm"
          style={{ cursor: 'pointer' }}
        >
          {f.file
            ? '✓ ' + f.file
            : 'Attach signed copy'}

          <Inp
            type="file"
            style={{ display: 'none' }}
            aria-label="Signed supplemental agreement"
            onChange={(e) => {
              if (e.target.files.length) {
                setF({
                  ...f,
                  file: e.target.files[0].name,
                });
              }

              e.target.value = '';
            }}
          />
        </label>

        <Btn
          className="btn sm g"
          disabled={!ok}
          onClick={add}
        >
          Upload supplemental agreement
        </Btn>
      </Block>
    </div>
  );
}


// TO rate review.

function RateReview({ p }) {
  const { update } = useStore();

  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');

  const items = [
    ...new Map(
      p.lines.map((line) => [
        lineKey(line),
        line,
      ])
    ).values(),
  ];

  const label = (line) =>
    ITEMS[line.item].n +
    ' ' +
    sizeTxt(ITEMS[line.item], line);

  const rate = Number(value);

  const valid =
    key &&
    value.trim() &&
    Number.isFinite(rate) &&
    rate > 0 &&
    reason.trim();

  const saveRate = () => {
    if (!valid) return;

    update((state) => {
      const proposal = state.proposals.find(
        (entry) => entry.id === p.id
      );

      if (
        !proposal ||
        proposal.rejected ||
        proposal.step !== 1 ||
        proposal.toReview !== 'pending' ||
        state.role !== 'TO'
      ) {
        return;
      }

      const lines = proposal.lines.filter(
        (line) => lineKey(line) === key
      );

      if (
        !lines.length ||
        lines.every(
          (line) => rateOf(line) === rate
        )
      ) {
        return;
      }

      const at = now();

      proposal.rateHistory ||= [];

      proposal.rateHistory.push({
        item: label(lines[0]),
        before: [
          ...new Set(lines.map(rateOf)),
        ],
        after: rate,
        by: state.role,
        user: state.session?.user,
        reason: reason.trim(),
        at,
      });

      lines.forEach((line) => {
        line.snap = {
          ...(line.snap ||
            snapOf(line, proposal, at)),
          r: rate,
          at,
          reviewed: true,
        };
      });

      proposal.revs ||= [];

      proposal.revs.push(
        snapshotOf(
          proposal,
          proposal.revs.length + 1,
          state.role,
          at
        )
      );
    });

    setReason('');
  };

  return (
    <Section className="card">
      <H3>Review estimate rates</H3>

      <div className="grid g2">
        <Field label="Estimate item">
          <Select
            value={key}
            onChange={(selected) => {
              setKey(selected);

              const item = items.find(
                (line) =>
                  lineKey(line) === selected
              );

              setValue(
                item
                  ? String(rateOf(item))
                  : ''
              );
            }}
            options={[
              ['', 'Choose an item'],

              ...items.map((line) => [
                lineKey(line),
                label(line),
              ]),
            ]}
          />
        </Field>

        <Field label="Revised rate per unit (₹)">
          <Inp
            type="number"
            min="0.01"
            step="0.01"
            value={value}
            onChange={(event) =>
              setValue(event.target.value)
            }
          />
        </Field>
      </div>

      <Field label="Reason for change">
        <TextArea
          rows={2}
          value={reason}
          onChange={(event) =>
            setReason(event.target.value)
          }
        />
      </Field>

      <Btn
        className="btn p"
        disabled={
          !valid ||
          items
            .filter(
              (line) => lineKey(line) === key
            )
            .every(
              (line) => rateOf(line) === rate
            )
        }
        onClick={saveRate}
      >
        Save revised rate
      </Btn>
    </Section>
  );
}


// Approval action panel.

function ActionPanel({ p, g }) {
  const { S, update, toast, setModal } = useStore();
  const cur = p.step;
  const who = stepRole(p, cur);
  const isCurrentOfficer = S.role === who;
  const ck = cur === 0 ? checks(p) : null; // re-submission runs the same checks as the first submission
  const [rem, setRem] = useState(cur === 0 ? 'Corrections made as advised. Re-submitted.' : 'Checked and found in order. Recommended.');
  const [f, setF] = useState({});
  const [signFor, setSignFor] = useState(''); // action waiting for the signature: approve / return / reject

  // Only the role assigned to the current workflow stage can see its action form.
  // Do not use S.demo here: demo mode must never bypass role-based approval.
  const can = isCurrentOfficer && !p.rejected && cur < 15 &&
    (cur > 0 || p.returned || p.withdrawn) && (!ck || ck.ok);
  const wd = isCurrentOfficer && canWithdraw(p, S.role);

  // Other roles see a simple status message, not another department's fields/buttons.
  if (!isCurrentOfficer) {
    const previousStep = cur > 0 ? cur - 1 : -1;
    const previousActionByThisRole = previousStep >= 0 &&
      (p.hist || []).some((entry) => entry.s === previousStep && entry.by === S.role);
    const completedLabel = previousStep >= 0 ? stepLabel(p, previousStep, g.total) : 'previous stage';
    return (
      <Block className="card">
        <H2>Approval status</H2>
        <Block className="note ok">
          {previousActionByThisRole
            ? `Your ${S.role} stage (${completedLabel}) has been completed successfully.`
            : `This proposal is not currently pending with your role (${S.role}).`}
        </Block>
        <Block className="note i" style={{ marginTop: 8 }}>
          <b>Waiting for next approval:</b> {stepLabel(p, cur, g.total)} ({who}).
          <br />No approval, return or rejection action is available in this login at this stage.
        </Block>
      </Block>
    );
  }
  const withdraw = () => {
    update((s) => { const x = s.proposals.find((y) => y.id === p.id); x.hist.push({ s: 0, by: 'Manager', act: 'Withdrawn for correction', at: now(), rem: rem || 'Withdrawn by the Manager before review', dsc: true }); x.step = 0; x.withdrawn = true; x.returned = false; s.estOpen = p.id; s.estStep = 2; });
    toast(p.id + ' withdrawn – open for correction in the estimate');
  };
  const openEst = (st) => update((s) => { s.estOpen = p.id; s.estStep = st == null ? 2 : st; });
  const updP = (fn) => update((s) => fn(s.proposals.find((x) => x.id === p.id)));

  const act = (kind) => {
    if (!can) return;

    const n = S.proposals.indexOf(p) + 400;

    update((s) => {
      const x = s.proposals.find(
        (y) => y.id === p.id
      );

      const st = x.step;
      const by = stepRole(x, st);

      if (
        st !== cur ||
        x.rejected ||
        stepRole(x, st) !== who
      ) {
        return;
      }

      // Return for correction.

      if (kind === 'return') {
        if (x.toReview) {
          x.toReview = 'required';
        }

        if (!x.revs || !x.revs.length) {
          x.revs = [
            snapshotOf(
              x,
              1,
              'Manager',
              (x.hist[0] && x.hist[0].at) ||
                now()
            ),
          ];
        }

        x.hist.push({
          s: st,
          by,
          act: 'Returned for correction',
          at: now(),
          rem,
          dsc: true,
        });

        x.step = 0;
        x.returned = true;

        return;
      }

      // Reject.

      if (kind === 'reject') {
        x.hist.push({
          s: st,
          by,
          act: 'Rejected',
          at: now(),
          rem,
          dsc: true,
        });

        x.rejected = true;

        return;
      }

      // Manager re-submission.

      if (st === 0) {
        x.returned = false;
        x.withdrawn = false;
        x.ver = (x.ver || 1) + 1;

        x.revs = x.revs || [];

        x.revs.push(
          snapshotOf(
            x,
            x.revs.length + 1,
            by,
            now()
          )
        );
      }

      // DGM forwards to TO.

      if (
        st === 1 &&
        x.toReview === 'required'
      ) {
        x.toReview = 'pending';

        x.hist.push({
          s: st,
          by,
          act: 'Recommended to TO',
          at: now(),
          rem,
          dsc: true,
        });

        return;
      }

      // TO forwards to GM.

      if (
        st === 1 &&
        x.toReview === 'pending'
      ) {
        x.toReview = 'complete';
      }

      // Finance budget head.

      if (st === 6) {
        x.bhead =
          f.bhead ||
          'Capital works – Projects 2026-27';
      }

      // Finance concurrence number.

      if (st === 8) {
        x.fcn = 'FCN/2026-27/' + n;
      }

      // Administrative sanction.

      if (st === 9) {
        x.asNo = 'AS/Dir(E)/2026-27/' + n;
      }

      // Technical sanction.

      if (st === 10) {
        x.tsBy =
          f.tsBy ||
          x.tsBy ||
          (g.total > 2e7 ? 'CGM' : 'GM');

        x.tsNo =
          'TS/' +
          x.tsBy +
          '/2026-27/' +
          n;
      }

      // BOQ and tender.

      if (st === 11) {
        const t = tenderDraft(x, g, f);

        x.tender = {
          ...t,
          pub: t.pub || today(),
          bids: NEW_BIDS.map((b) => ({
            ...b,
          })),
        };
      }

      // LOA / Work Order.

      if (st === 12) {
        x.loa =
          (totalOf(x) > 1e6
            ? 'LOA'
            : 'WO') +
          '/2026-27/' +
          n;
      }

      // Agreement.

      if (st === 14) {
        x.agr = {
          no:
            f.agNo ||
            'Agt. No. 30/2026-27',
          dt: today(),
          months: +f.agM || 6,
        };
      }

      // Record approval action.

      x.hist.push({
        s: st,
        by,

        act:
          st === 0
            ? 'Re-submitted'
            : who === 'TO'
              ? 'Reviewed rates and forwarded to GM'
              : stepVerb(st),

        at: now(),
        rem,
        dsc: true,
      });

      x.step = st + 1;
    });

    if (kind === 'return') {
      toast('Returned to Manager');
    } else if (kind === 'reject') {
      toast('Proposal rejected');
    } else if (
      cur === 1 &&
      p.toReview === 'required'
    ) {
      toast('Sent to TO for rate review');
    } else {
      toast(
        cur === 14
          ? 'Agreement concluded – work handed over for execution'
          : stepVerb(cur) +
              ' – sent to ' +
              (stepRole(
                {
                  ...p,
                  step: cur + 1,
                },
                cur + 1
              ) || 'next stage')
      );
    }
  };

  // name of the action, shown on the button and in the signature box
  const verb = cur === 0 ? 'Re-submit' : who === 'TO' ? 'Forward to GM' : stepVerb(cur);
  const needCert = cur === 5 && !p.visibilityCertificate; // the CDC must upload the certificate first
  const uid = (S.session && S.session.user) || S.role;

  // runs the action and keeps the signature with its approval entry
  const signed = (sig, keep) => {
    const kind = signFor;
    setSignFor('');
    act(kind);
    update((s) => {
      const x = s.proposals.find((y) => y.id === p.id);
      const h = x.hist[x.hist.length - 1];
      if (h && h.s === cur && !h.sig) h.sig = { ...sig, user: uid };
      if (keep) s.signs = { ...(s.signs || {}), [uid]: { img: sig.img, name: sig.name } };
    });
  };

  return (
    <Block className="card">
      {signFor && (
        <SignBox
          action={signFor === 'approve' ? verb : signFor === 'return' ? 'Return for correction' : 'Reject'}
          info={[['Proposal', p.id + ' – ' + p.name], ['Estimate value', rs(g.total)], ['Remarks', rem || '—']]}
          role={S.role} user={uid} saved={S.signs && S.signs[uid]}
          onCancel={() => setSignFor('')} onSign={signed}
        />
      )}
      <H2>{who === 'TO' ? 'TO review' : STEPS[cur].t}</H2>
      <P className="small">Pending with <b>{who}</b>. You are logged in as {S.role}; this stage is assigned to your role.
      </P>
      {who === 'TO' && S.role === 'TO' && !p.rejected && <RateReview p={p} />}
      <StepForm p={p} g={g} s={cur} f={f} setF={setF} setModal={setModal} updP={updP} />
      <Lbl className="f" style={{ marginTop: 10 }}>Remarks<TextArea id="wfRem" rows={2} value={rem} onChange={(e) => setRem(e.target.value)} /></Lbl>
      <Block className="row" style={{ marginTop: 12 }}>
        <Btn className="btn g" data-act="approve" disabled={!can || needCert} title={needCert ? 'Upload the Visibility Certificate first' : undefined} onClick={() => setSignFor('approve')}>{verb} &amp; sign</Btn>
        {cur > 0 && <><Btn className="btn" data-act="return" disabled={!can} onClick={() => setSignFor('return')}>Return for correction</Btn><Btn className="btn" data-act="reject" disabled={!can} onClick={() => setSignFor('reject')}>Reject</Btn></>}
        {wd && <Btn className="btn" data-act="withdraw" onClick={withdraw} title="Only before the DGM acts on it">Withdraw to edit</Btn>}
        <Lnk className="btn" href="#estimate" data-act="openEst" onClick={() => openEst()}>{cur === 0 && !p.rejected && S.role === 'Manager' ? 'Correct the estimate' : 'View estimate (read-only)'}</Lnk>
      </Block>
      {ck && !ck.ok && <Block className="note bad" style={{ marginTop: 8 }}>Re-submission is blocked until: {ck.list.filter((x) => !x[0]).map((x) => x[2]).join('; ')}.</Block>}
      {cur === 1 && who === 'DGM' && S.role === 'Manager' && !wd && <P className="small" style={{ marginTop: 8, marginBottom: 0 }}>Withdrawal is possible only until the DGM acts on the proposal.</P>}
      {cur === 0 && <P className="small" style={{ marginTop: 8, marginBottom: 0 }}>The Manager can correct and re-submit a returned estimate. After submission, the proposal moves to the DGM stage and the Manager sees the waiting status only.</P>}
    </Block>
  );
}


// =====================================================
// PROPOSAL CHANGE HISTORY
// =====================================================

// Format previous and updated values.

const auditValue = (value) => {
  if (value == null || value === '') {
    return '—';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
};


// Display changes made by higher-level officers.

function ProposalChangeHistory({ proposal }) {
  const entries = Array.isArray(
    proposal.changeHistory
  )
    ? proposal.changeHistory
    : [];

  const cellStyle = {
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    maxWidth: 260,
  };

  return (
    <Section
      className="card w"
      style={{ marginTop: 12 }}
    >
      <H3>Proposal Change History</H3>

      {entries.length === 0 && (
        <P className="small">
          No field changes recorded yet.
        </P>
      )}

      {entries
        .slice()
        .reverse()
        .map((entry, index) => (
          <details
            key={entries.length - index}
            open={
              index === 0 ? true : undefined
            }
            style={{ marginTop: 8 }}
          >
            <summary
              style={{ cursor: 'pointer' }}
            >
              <b>{entry.action}</b>
              {' · '}
              {entry.role}

              {entry.simulatedBy
                ? ' (simulated by ' +
                  entry.simulatedBy +
                  (entry.user
                    ? ': ' + entry.user
                    : '') +
                  ')'
                : entry.user
                  ? ' (' + entry.user + ')'
                  : ''}

              {' · ' +
                new Date(
                  entry.at
                ).toLocaleString('en-IN')}
            </summary>

            {entry.reason && (
              <P className="small">
                {entry.reason}
              </P>
            )}

            <div className="scroll">
              {!entry.changes.length ? (
                <P className="small">
                  No proposal fields changed;
                  approval action and remarks recorded.
                </P>
              ) : (
                <Tbl>
                  <THead>
                    <Tr>
                      <Th>Modified field</Th>
                      <Th>Previous value</Th>
                      <Th>Updated value</Th>
                    </Tr>
                  </THead>

                  <TBody>
                    {entry.changes.map(
                      (change, row) => (
                        <Tr key={row}>
                          <Td style={cellStyle}>
                            {change.field}
                          </Td>

                          <Td style={cellStyle}>
                            {auditValue(
                              change.before
                            )}
                          </Td>

                          <Td style={cellStyle}>
                            {auditValue(
                              change.after
                            )}
                          </Td>
                        </Tr>
                      )
                    )}
                  </TBody>
                </Tbl>
              )}
            </div>
          </details>
        ))}
    </Section>
  );
}


// =====================================================
// MAIN WORKFLOW COMPONENT
// =====================================================

export default function Workflow() {
  const {
    S,
    update,
    toast,
    setModal,
    setDrill,
  } = useStore();

  const list = ownProposals(S.proposals);

  if (!list.length) {
    return (
      <>
        <div className="ph">
          <div>
            <H1>Approvals &amp; Sanctions</H1>

            <P className="sub">
              The proposal moves level by level.
              Each officer sees only what is pending
              with their role; every action is
              time-stamped and digitally signed.
            </P>
          </div>
        </div>

        <Section className="card">
          <H2>No proposals yet</H2>

          <P>
            A proposal appears here once the
            Manager (Level 1) completes the
            8 steps of <b>New Estimate</b> and
            submits it.

            It then moves DGM → TO → GM → CGM
            → Director → CDC → Finance → MD /
            Govt → FCN → AS → TS → BOQ &
            tender → LOA → Schedule A →
            agreement.
          </P>

          {S.role === 'Manager' && (
            <Btn
              className="btn p"
              onClick={() => {
                update((s) => {
                  s.estOpen = null;
                  s.estStep = 0;
                });

                window.location.hash =
                  'estimate';
              }}
            >
              + New proposal
            </Btn>
          )}
        </Section>
      </>
    );
  }

  const selId =
    S.sel &&
    list.find((p) => p.id === S.sel)
      ? S.sel
      : (
          pendingFor(list, S.role)[0] ||
          list[0]
        ).id;

  const p = list.find(
    (x) => x.id === selId
  );

  const g = genAbs(p);
  const cur = p.step;

  const docs = [
    ['abstract', 'Abstract estimate', true],

    ['ga', 'General Abstract', true],

    ['as', 'AS proceedings', !!p.asNo],

    ['boq', 'BOQ', cur >= 11],

    [
      'loa',
      p.loa && p.loa.startsWith('WO')
        ? 'Work Order'
        : 'LOA',
      !!p.loa,
    ],

    ['sa', 'Schedule A', cur >= 14],
  ];

  return (
    <>
      <div className="ph">
        <div>
          <H1>Approvals &amp; Sanctions</H1>

          <P className="sub">
            The proposal moves level by level.
            Each officer sees only what is pending
            with their role; every action is
            time-stamped and digitally signed.
          </P>
        </div>

        <Lbl
          className="f"
          style={{
            minWidth: 280,
            flex: '0 1 460px',
          }}
        >
          Proposal

          <Select
            id="selP"
            value={p.id}
            onChange={(v) =>
              update((s) => {
                s.sel = v;
              })
            }
            options={list.map((x) => [
              x.id,
              x.id +
                ' – ' +
                x.name.slice(0, 60),
            ])}
          />
        </Lbl>
      </div>

      {/* Proposal summary */}

      <div className="sumbar">
        <div>
          <small>
            {p.id} · {p.head}
          </small>

          <b style={{ fontSize: 17 }}>
            {p.name}
          </b>
        </div>

        <div
          className="drillable"
          title="Click to view the General Abstract"
          onClick={() =>
            setModal({
              kind: 'ga',
              pid: p.id,
            })
          }
        >
          <small>Estimate</small>
          <b>{rs(g.total)}</b>
        </div>

        <div>
          <small>Status</small>

          <b style={{ fontSize: 16 }}>
            {statusOf(p)}
          </b>
        </div>
      </div>

      <div
        className="grid"
        style={{
          gridTemplateColumns:
            'minmax(0,1fr) minmax(0,1.15fr)',
        }}
      >
        {/* Approval trail */}

        <Section className="card w">
          <H2>Approval trail</H2>

          <ol className="tl">
            {STEPS.map((s, i) => {
              const h = [...p.hist]
                .reverse()
                .find((x) => x.s === i);

              const done =
                i < cur || cur >= 15;

              const isCur =
                i === cur &&
                cur < 15 &&
                !p.rejected;

              return (
                <li
                  key={i}
                  className={
                    h ? 'drillable' : ''
                  }
                  onClick={() => {
                    const hs = p.hist.filter(
                      (x) => x.s === i
                    );

                    if (hs.length) {
                      setDrill({
                        title:
                          stepLabel(
                            p,
                            i,
                            g.total
                          ) +
                          ' – ' +
                          p.id,

                        sub:
                          'Every action recorded at this level (time-stamped, digitally signed).',

                        cols: [
                          { h: 'When' },
                          { h: 'Officer' },
                          { h: 'Action' },
                          { h: 'Remarks' },
                          { h: 'DSC' },
                        ],

                        rows: hs.map((x) => ({
                          c: [
                            x.at,
                            x.by,
                            x.act,
                            x.rem || '—',
                            x.dsc ? '✔' : '—',
                          ],
                        })),
                      });
                    }
                  }}
                >
                  <span
                    className={
                      'dot ' +
                      (done
                        ? 'done'
                        : isCur
                          ? 'cur'
                          : '')
                    }
                  >
                    {done ? '✔' : i + 1}
                  </span>

                  <div>
                    <b>
                      {stepLabel(
                        p,
                        i,
                        g.total
                      )}
                    </b>

                    <div className="who">
                      {stepRole(p, i)}

                      {h ? (
                        <>
                          {' · '}
                          {h.at}
                          {' · '}
                          {h.act}

                          {h.dsc && (
                            <>
                              {' · '}

                              <span className="dsc">
                                ✔ DSC
                              </span>
                            </>
                          )}
                        </>
                      ) : isCur ? (
                        <>
                          {' · '}

                          <b
                            style={{
                              color: 'var(--c4)',
                            }}
                          >
                            pending
                          </b>
                        </>
                      ) : null}
                    </div>

                    {h && h.rem && (
                      <div className="small">
                        “{h.rem}”
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </Section>

        {/* Approval actions */}

        <Section>
          {p.rejected ? (
            <Block className="note bad">
              This proposal was rejected and is
              closed.
            </Block>
          ) : cur >= 15 ? (
            <Block className="card">
              <H2>Agreement concluded</H2>

              <P>
                {p.agr ? p.agr.no : ''}
                {' · completion period '}
                {p.agr ? p.agr.months : ''}
                {' months.'}
              </P>

              <Block className="note ok">
                Handed over for execution:
                the work is now available for
                e-MBook issue against this
                Proposal ID, AS {p.asNo || ''},
                TS {p.tsNo || ''} and Schedule A.
              </Block>

              <Btn
                className="btn p"
                data-act="openEmb"
                onClick={() => {
                  update((s) => {
                    s.execSel = p.id;
                    s.module = 'm2';
                  });

                  toast(
                    'Switched to Module II'
                  );

                  window.location.hash =
                    'embook';
                }}
              >
                Open e-MBook &amp; execution
                (Module II)
              </Btn>{' '}

              <Lnk
                className="btn"
                href="#agreements"
                onClick={() =>
                  update((s) => {
                    s.tSel = p.id;
                  })
                }
              >
                Agreement register →
              </Lnk>

              <SuppAgreements p={p} />
            </Block>
          ) : (
            <ActionPanel
              key={
                p.id +
                ':' +
                cur +
                ':' +
                (p.toReview || '')
              }
              p={p}
              g={g}
            />
          )}

          {/* Estimate revision history */}
            {p.visibilityCertificate && !(cur === 5 && S.role === 'CDC' && !p.rejected) && (
            <VisibilityCertificate p={p} ro />
          )}
          <ApprovalHistory p={p} />

          <Revisions key={'rev-' + p.id} p={p} />

          {/* Officer modification history */}

          <ProposalChangeHistory
            key={'hist-' + p.id}
            proposal={p}
          />

          {/* Rate modification history */}

          {!!p.rateHistory?.length && (
            <Section
              className="card"
              style={{ marginTop: 12 }}
            >
              <H3>Rate change history</H3>

              <div className="scroll">
                <Tbl>
                  <THead>
                    <Tr>
                      <Th>Item</Th>

                      <Th>
                        Previous → revised rate
                      </Th>

                      <Th>Officer</Th>
                      <Th>Reason</Th>
                    </Tr>
                  </THead>

                  <TBody>
                    {p.rateHistory.map(
                      (change, index) => (
                        <Tr key={index}>
                          <Td>{change.item}</Td>

                          <Td>
                            {change.before
                              .map((value) =>
                                rs(value)
                              )
                              .join(', ')}

                            {' → '}

                            {rs(change.after)}
                          </Td>

                          <Td>
                            {change.by}
                            {' · '}
                            {change.user}

                            <br />

                            {change.at}
                          </Td>

                          <Td>{change.reason}</Td>
                        </Tr>
                      )
                    )}
                  </TBody>
                </Tbl>
              </div>
            </Section>
          )}

          {/* Generated documents */}

          <details
            className="card w"
            style={{ marginTop: 12 }}
          >
            <summary>
              Documents generated
            </summary>

            <Block className="row">
              {docs.map(([k, t, ok]) => (
                <Btn
                  key={k}
                  className="btn sm"
                  data-act="doc"
                  data-d={k}
                  disabled={!ok}
                  onClick={() =>
                    setModal({
                      kind: k,
                      pid: p.id,
                    })
                  }
                >
                  {t}
                </Btn>
              ))}
            </Block>
          </details>
        </Section>
      </div>
    </>
  );
}