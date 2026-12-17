// Rate Masters: machinery hire charges and centering charges (tender 2.1.1.1 – SoR contents 2 and 4)

import React, { useState } from 'react';
import { Select } from '../../components/common.jsx';
import { inr } from '../../lib/format.js';
import HC from '../../data/hire-centering-2025-26.json';
import { Block, H2, Inp, Lbl, P, TBody, THead, Tbl, Td, Th, Tr } from '../../components/ui/index.jsx';

export function HireTab() {
  const [q, setQ] = useState('');
  const list = HC.hire.filter((h) => !q || h.n.toLowerCase().includes(q.toLowerCase()));
  return (
    <Block className="card"><H2>Machinery rates & hourly hire charges – SoR 2025-26</H2>
      <P className="small">Hire charges include fuel and crew charges. Used in the rate analysis of items done with machinery (excavators, transit mixers, water tankers, dewatering pumps etc.). Source: {HC.src}.</P>
      <Lbl className="f" style={{ maxWidth: 360, marginBottom: 10 }}>Search machinery<Inp type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. tanker, dewatering, shovel" /></Lbl>
      <div className="scroll" style={{ maxHeight: 560, overflow: 'auto' }}><Tbl>
        <THead><Tr><Th>Machinery</Th><Th>Unit</Th><Th className="n">Hire (₹)</Th><Th className="n">Fuel (₹)</Th><Th className="n">Crew (₹)</Th><Th className="n">Total (₹)</Th></Tr></THead>
        <TBody>{list.map((h) => <Tr key={h.n}><Td>{h.n}</Td><Td>{h.u}</Td><Td className="n">{inr(h.h)}</Td><Td className="n">{inr(h.f)}</Td><Td className="n">{inr(h.c)}</Td><Td className="n"><b>{inr(h.t)}</b></Td></Tr>)}</TBody>
      </Tbl></div>
      <P className="small">{list.length} of {HC.hire.length} machines.</P>
    </Block>
  );
}

export function CenteringTab() {
  const [k, setK] = useState(0);
  const g = HC.cent[k];
  return (
    <Block className="card"><H2>Centering & scaffolding charges – SoR 2025-26</H2>
      <P className="small">Hire charges for centering and scaffolding used in the construction of buildings, bridges and RCC structures (valve chambers, pump houses, reservoirs).</P>
      <Lbl className="f" style={{ maxWidth: 360, marginBottom: 10 }}>Shuttering type<Select value={String(k)} onChange={(v) => setK(+v)} options={HC.cent.map((c, i) => [String(i), c.t])} /></Lbl>
      <div className="scroll"><Tbl>
        <THead><Tr><Th>Structural member</Th><Th className="n">Material hire (₹)</Th><Th className="n">Labour (₹)</Th><Th className="n">Centering charge (₹)</Th><Th>Unit</Th></Tr></THead>
        <TBody>{g.r.map((r) => <Tr key={r.n}><Td>{r.n}</Td><Td className="n">{inr(r.m, 0)}</Td><Td className="n">{inr(r.l, 0)}</Td><Td className="n"><b>{inr(r.t, 0)}</b></Td><Td>{r.u}</Td></Tr>)}</TBody>
      </Tbl></div>
      <Block className="note i" style={{ marginTop: 10 }}>{HC.centNote}</Block>
    </Block>
  );
}
