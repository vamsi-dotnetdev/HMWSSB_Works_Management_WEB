// All Proposals: every proposal created by the Manager (sample data hidden), with filters by head, stage and
// search, its status and value. Click a row to open it in Approvals & Sanctions.
import React from 'react';
import { useStore } from '../../state/store.jsx';
import { Select, StatusTag, Exportable } from '../../components/common.jsx';
import { HEADS, GROUPS, stageGroup } from '../../lib/constants.js';
import { totalOf } from '../../lib/estimate.js';
import { stepRole, ownProposals } from '../../lib/workflow.js';
import { amt } from '../../lib/format.js';
import { Block, Btn, H1, Inp, Lbl, P, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';
import { wardIdForProposal } from '../../lib/wardLookup.js';

export default function Proposals({ go }) {
  const { S, update } = useStore();
  const f = S.filt;
  const q = f.q.toLowerCase();
  const setF = (k, v) => update((s) => { s.filt[k] = v; });
  const mine = ownProposals(S.proposals);
  const filtered = !!(f.head || f.grp || f.q);
  const list = mine.filter((p) => (!f.head || p.head === f.head) && (!f.grp || stageGroup(p.step) === f.grp) && (!q || [p.id, p.name, p.asNo, p.tsNo].join(' ').toLowerCase().includes(q)));
  return (
    <>
      <div className="ph">
        <div><H1>All Proposals</H1><P className="sub">Every work gets one Proposal ID that stays with it from estimate and sanction through tendering, execution and billing.</P></div>
        <Btn className="btn p" onClick={() => { update((s) => { s.estOpen = null; s.estStep = 0; }); go('estimate'); }}>+ New proposal</Btn>
      </div>
      <Block className="row" style={{ marginBottom: 12 }}>
        <Lbl className="f" style={{ width: 220 }}>Head of works<Select id="fHead" value={f.head} onChange={(v) => setF('head', v)} options={[['', 'All heads'], ...HEADS]} /></Lbl>
        <Lbl className="f" style={{ width: 200 }}>Stage<Select id="fGrp" value={f.grp} onChange={(v) => setF('grp', v)} options={[['', 'All stages'], ...GROUPS]} /></Lbl>
        <Lbl className="f" style={{ flex: 1, minWidth: 200 }}>Search<Inp type="text" id="fQ" value={f.q} onChange={(e) => setF('q', e.target.value)} placeholder="Proposal ID or name of work" /></Lbl>
      </Block>
      <Exportable name="proposals"><div className="scroll"><Tbl>
        <THead><Tr><Th>Proposal ID</Th><Th>Name of work</Th><Th>Head</Th><Th>Proposal Type</Th><Th className="n">Estimate</Th><Th>Status</Th><Th>With</Th></Tr></THead>
        <TBody>
          {list.length ? (
            list.map((p) => (
              <Tr
                key={p.id}
                className="click"
                onClick={() => {
                  update((s) => { s.sel = p.id; });
                  go('workflow');
                }}
              >
                <Td>
                  <b>{p.id}</b>
                  <div className="small">Ward ID: {wardIdForProposal(p) ?? '—'}</div>
                </Td>
                <Td>{p.name}</Td>
                <Td>{p.head}</Td>
                <Td>{p.proposalType || 'Unspecified'}</Td>
                <Td className="n">{amt(totalOf(p))}</Td>
                <Td><StatusTag p={p} /></Td>
                <Td>{p.step < 15 && !p.rejected ? stepRole(p, p.step) : '—'}</Td>
              </Tr>
            ))
          ) : (
            <Tr>
              <Td colSpan={7}>
                {mine.length ? (
                  <>
                    No proposals match these filters.{' '}
                    <Btn
                      type="button"
                      className="btn sm"
                      onClick={() => update((s) => {
                        s.filt = { head: '', grp: '', q: '' };
                      })}
                    >
                      Clear filters
                    </Btn>
                  </>
                ) : (
                  <>
                    No proposals yet. Click <b>+ New proposal</b>, complete the 8 steps
                    of the estimate and submit it. The proposal will appear here with
                    its Proposal ID.
                  </>
                )}
              </Td>
            </Tr>
          )}
        </TBody>
      </Tbl></div></Exportable>
      {filtered && mine.length > 0 && <P className="small">Filtered: showing {list.length} of {mine.length} proposals.</P>}
      <P className="demo-flag">Proposals created through New Estimate. Values are worked out live from the SoR 2025-26 rates.</P>
    </>
  );
}
