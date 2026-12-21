// Search-as-you-type dropdown (combobox).
// The box shows the chosen value. Type a letter or two and only the matching options appear
// (match anywhere in the text, upper/lower case ignored, also in the Telugu / Urdu text on screen).
// Keyboard: ↓ / ↑ move, Enter picks, Esc cancels. Works with touch.
// Props are the same as Select: value, onChange(value), options ([value, text] or plain text), id, className, aria-label, disabled.
// Drawn with MUI: OutlinedInput for the box, Paper + List + ListItemButton for the floating list.
 
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { trUI } from '../lib/i18n.js';
import { Box, List, ListItemButton, Paper } from '@mui/material';
import { Inp } from './ui/index.jsx';
 
const MAX_SHOWN = 200; // longest list drawn at once; type more letters to narrow it
 
export function normOptions(options) {
  return (options || []).map((o) => {
    const [v, t] = Array.isArray(o) ? o : [o, o];
    return { v: String(v), t: String(t) };
  });
}
 
export default function SearchSelect({ value, onChange, options, id, className, style, disabled, placeholder, showAllOnOpen = true, ...rest }) {
  const opts = useMemo(() => normOptions(options), [options]);
  const val = value == null ? '' : String(value);
  const cur = opts.find((o) => o.v === val);
  const empty = opts.find((o) => o.v === '');
  // What the closed box shows: the chosen option, else the empty option ("Choose…", "All heads"), else the raw value
  const shown = cur ? cur.t : val || (empty ? empty.t : placeholder || '');
  const isPh = !cur || cur.v === '';
 
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [hint, setHint] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const inp = useRef(null);
  const list = useRef(null);
  const lid = useId().replace(/:/g, '') + '-lb';
 
const needle = q.trim().toLowerCase();

const matches = useMemo(() => {
  return opts.filter((o) => {
    // Exclude Choose placeholder
    if (o.v === '' && /^choose/i.test(o.t)) {
      return false;
    }

    // Display all options when search is empty
    if (!needle) return true;

    // Filter options while typing
    return (
      o.t.toLowerCase().includes(needle) ||
      o.v.toLowerCase().includes(needle)
    );
  });
}, [opts, needle]);

const open = focus && !disabled && (!!needle || hint);

const showList = open;
 
  // place the list under the box (or above it when there is no room below); it floats over everything
  const place = () => {
    const el = inp.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const up = below < 220 && r.top > below;
    const vw = document.documentElement.clientWidth;
    const width = Math.min(Math.max(r.width, 280), vw - 16);
    const left = Math.max(8, Math.min(r.left, vw - width - 8));
    setPos({ left, width, top: up ? null : r.bottom + 4, bottom: up ? window.innerHeight - r.top + 4 : null, maxH: Math.max(140, Math.min( showAllOnOpen ? 480 : 320, (up ? r.top : below) - 12)) });
  };
  useLayoutEffect(() => { if (open) place(); }, [open, needle]);
  useEffect(() => {
    if (!open) return undefined;
    const h = () => place();
    window.addEventListener('scroll', h, true);
    window.addEventListener('resize', h);
    return () => { window.removeEventListener('scroll', h, true); window.removeEventListener('resize', h); };
  }, [open]);
  useEffect(() => { setActive(0); }, [needle]);
  useEffect(() => {
    if (!showList || !list.current) return;
    const a = list.current.querySelector('[data-i="' + active + '"]');
    if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
  }, [active, showList]);
 
  // focus stays in the box after a pick, so Tab moves on to the next field
  const pick = (o) => {
    setQ('');
    setHint(false);
    if (o.v !== val) onChange(o.v);
  };
  const cancel = () => { setQ(''); setHint(false); };
 
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (matches.length) setActive((a) => Math.min(a + 1, Math.min(matches.length, MAX_SHOWN) - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { if (showList) { e.preventDefault(); if (matches[active]) pick(matches[active]); } }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); e.stopPropagation(); cancel(); } }
  };
 
  const shownList = matches.slice(0, MAX_SHOWN);
  const activeId = showList && shownList[active] ? lid + '-' + active : undefined;
 
  return (
    <Box component="span" className={'cb' + (disabled ? ' off' : '') + (open ? ' on' : '')} style={style}>
      {/* MUI OutlinedInput (through Inp); ref = the real <input>, used to place the list under it */}
      <Inp
        ref={inp}
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={lid}
        aria-activedescendant={activeId}
        autoComplete="off"
        spellCheck={false}
        className={(className ? className + ' ' : '') + 'cb-in' + (isPh ? ' cb-ph' : '')}
        value={q}
        placeholder={shown}
        title={open ? undefined : shown}
        disabled={disabled}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => { setFocus(true); setHint(true); setActive(0); }}
        onClick={() => { if (!open) { setActive(0); setHint(true); } }}
        onBlur={() => { setFocus(false); setHint(false); setQ(''); }}
        onKeyDown={onKey}
        {...rest}
      />
      <Box component="span" className="cb-ic" aria-hidden="true" />
      {open && pos && createPortal(
        <Paper
          elevation={8}
          className="cb-pop"
          style={{ left: pos.left, width: pos.width, top: pos.top ?? undefined, bottom: pos.bottom ?? undefined, maxHeight: pos.maxH }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {!needle && !showAllOnOpen
            ? <Box className="cb-hint">{'Type to search · ' + opts.filter((o) => o.v !== '').length + ' options'}</Box>
            : (
              <List dense disablePadding id={lid} role="listbox" ref={list} className="cb-list">
  {shownList.map((o, i) => (
    <ListItemButton
      component="li"
      selected={i === active}
      key={o.v + '|' + i}
      id={lid + '-' + i}
      data-i={i}
      role="option"
      aria-selected={o.v === val}
      className={(i === active ? 'act ' : '') + (o.v === val ? 'sel' : '')}
      onMouseEnter={() => setActive(i)}
      onClick={() => pick(o)}
    >{o.t}</ListItemButton>
  ))}
  {!matches.length && <Box component="li" className="cb-none" aria-disabled="true">No matches found</Box>}
  {matches.length > MAX_SHOWN && <Box component="li" className="cb-none" aria-disabled="true">Showing {MAX_SHOWN} of {matches.length} options. Type to narrow your search.</Box>}
</List>
            )}
        </Paper>,
        document.body,
      )}
    </Box>
  );
}
 