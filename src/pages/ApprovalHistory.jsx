import React from 'react';
import { stepLabel } from '../../lib/workflow.js';
import { totalOf } from '../../lib/estimate.js';
import { downloadCSV } from '../../lib/export.js';
import { Block, Btn, H3, Section, TBody, THead, Tag, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

const clsOf = (act) => (/Returned|Rejected|Withdrawn/.test(act) ? 'warn' : 'ok');

export default function ApprovalHistory({ p }) {
  const total = totalOf(p);
  const list = p.hist || [];
  // the TO review is a part of the DGM stage, so it is named from the officer who acted
  const stage = (h) => (h.s === 1 && h.by === 'TO' ? 'TO Review' : stepLabel({ ...p, toReview: null }, h.s, total));
  const csv = () => downloadCSV([
    ['S.No', 'Date and time', 'Stage', 'Officer', 'Action', 'Remarks', 'Signed', 'Name of the officer'],
    ...list.map((h, i) => [i + 1, h.at, stage(h), h.by, h.act, h.rem || '', h.dsc ? 'Yes' : 'No', h.sig ? h.sig.name : '']),
  ], 'approval-history-' + p.id.replace(/\W+/g, '-') + '.csv');

  if (!list.length) return null;
  return (
    <Section className="card w" style={{ marginTop: 12 }}>
      <Block className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H3 style={{ margin: 0 }}>Verification and approval history</H3>
        <Btn className="btn sm" onClick={csv}>Export Excel (CSV)</Btn>
      </Block>
      <div className="scroll" style={{ marginTop: 8, maxHeight: 420, overflowY: 'auto' }}><Tbl>
        <THead><Tr><Th>#</Th><Th>Date and time</Th><Th>Stage and officer</Th><Th>Action and remarks</Th></Tr></THead>
        <TBody>{list.map((h, i) => (
          <Tr key={i}>
            <Td>{i + 1}</Td>
            <Td>{h.at}</Td>
            <Td>{stage(h)}<br /><span className="small">{h.by}</span></Td>
            <Td>
              <Tag className={'tag ' + clsOf(h.act)}>{h.act}</Tag>
              {h.sig ? <> <span className="dsc">✔ Signed</span></> : h.dsc && <> <span className="dsc">✔ DSC</span></>}
              {h.rem && <><br /><span className="small">{h.rem}</span></>}
              {h.sig && (
                <div style={{ marginTop: 4 }}>
                  <img src={h.sig.img} alt={'Signature of ' + h.sig.name} style={{ height: 44, maxWidth: 160, objectFit: 'contain', background: '#fff', display: 'block' }} />
                  <span className="small">{h.sig.name} ({h.sig.user})</span>
                </div>
              )}
            </Td>
          </Tr>
        ))}</TBody>
      </Tbl></div>
    </Section>
  );
}