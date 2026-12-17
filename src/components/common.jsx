// Small shared components
 
import React, { useRef } from 'react';
import { downloadCSV, tableRows } from '../lib/export.js';
import { ICONS } from '../lib/constants.js';
import { statusOf, statusClass } from '../lib/workflow.js';
import { ITEMS, uniqueSizes, sizeOptionLabel, sizeTxt } from '../lib/estimate.js';
import SearchSelect from './SearchSelect.jsx';
import { Card, CardActionArea, FormControl, FormLabel, Snackbar } from '@mui/material';
import { Block, Btn, NativeSel, Tag } from './ui/index.jsx';
 
// Lists longer than this become search-as-you-type boxes; shorter ones stay normal dropdowns
const SEARCH_MIN = 6;
 
export function Icon({ name }) {
  return <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }} />;
}
 
// KPI card. Pass onClick to make it a button that opens the related page.
export function Kpi({ k, icon, label, value, small, onClick }) {
  const body = (
    <>
      <div className="ic"><Icon name={icon} /></div>
      <span>{label}</span>
      <b>{value}</b>
      <small>{small}</small>
    </>
  );
  // MUI Card; when clickable the whole card is a CardActionArea (keeps the "kpi click" class for styling and tests)
  return onClick
    ? <Card variant="outlined" className={'kpi click ' + k} style={{ padding: 0 }}><CardActionArea className="kpi-act" onClick={onClick}>{body}</CardActionArea></Card>
    : <Card variant="outlined" className={'kpi ' + k}>{body}</Card>;
}
 
// Drill-down inside a page: scroll to a section and highlight it for a moment
export function jump(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.tagName === 'DETAILS') el.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1800);
}
 
export function StatusTag({ p }) {
  return <Tag className={'tag ' + statusClass(p)}>{statusOf(p)}</Tag>;
}
 
// Dropdown used on every page. Long lists (6 or more choices, not counting "Choose…" / "All …")
// are search-as-you-type: the box starts empty and typing a letter or two lists only the matches.
// Pass search={true|false} to force one or the other.
export function Select({ value, onChange, options, search, ...rest }) {
  const n = options.filter((o) => (Array.isArray(o) ? o[0] : o) !== '').length;
  if (search ?? n >= SEARCH_MIN) return <SearchSelect value={value} onChange={onChange} options={options} {...rest} />;
  return (
    <NativeSel value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => {
        const [v, t] = Array.isArray(o) ? o : [o, o];
        return <option key={v} value={v}>{t}</option>;
      })}
    </NativeSel>
  );
}
 
// The diameter (mm) dropdown – lists only the sizes that exist in the SoR for this item
export function SizeSelect({ item, value, onChange, id }) {
  const it = ITEMS[item];
  return <Select id={id} className="dd" value={value} onChange={onChange} options={uniqueSizes(it).map((v) => [v, sizeOptionLabel(v)])} />;
}
 
export function SizeBadge({ it, l }) {
  const t = sizeTxt(it, l);
  return t ? <span className="size">{t}</span> : null;
}
 
export function Field({ label, req, children, style }) {
  return (
    // MUI FormControl rendered as a <label>, so clicking the caption focuses the input
    <FormControl component="label" className="f" style={style}>
      <FormLabel component="span" required={!!req}>{label}</FormLabel>
      {children}
    </FormControl>
  );
}
 
// Wrap any table; adds an 'Export Excel (CSV)' button that exports the table as shown
export function Exportable({ name, children }) {
  const ref = useRef(null);
  return (
    <div ref={ref}>
      <Block className="row" style={{ justifyContent: 'flex-end', marginBottom: 6 }}>
        <Btn className="btn sm" onClick={() => downloadCSV(tableRows(ref.current.querySelector('table')), name + '.csv')}>Export Excel (CSV)</Btn>
      </Block>
      {children}
    </div>
  );
}
 
// Short message at the bottom of the screen (MUI Snackbar); the store clears msg after a few seconds
export function Toast({ msg }) {
  return <Snackbar open={!!msg} message={msg} className="toast on" anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />;
}
 