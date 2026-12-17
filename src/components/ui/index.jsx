// Material UI building blocks used by every page.
//
// The pages were first written with plain HTML elements and CSS classes such as
//   <button className="btn sm a">, <span className="tag ok">, <div className="note i">, <table>, <input>.
// Each component below takes the SAME props and class names and renders the matching Material UI
// component, so the pages keep working exactly as before but now draw MUI controls:
//
//   Btn      <button className="btn …">   -> MUI Button  (p = primary, a = accent/orange, g = green, sm = small)
//            <button> without "btn"       -> MUI ButtonBase (cards, menu rows, step tabs keep their own look)
//   Lnk      <a>                          -> MUI Link (or a Button when it has the "btn" class)
//   Inp      <input>                      -> MUI OutlinedInput / Checkbox / Radio / file Button
//   TextArea <textarea>                   -> MUI OutlinedInput multiline
//   NativeSel<select>                     -> MUI NativeSelect (keeps the real <select>, good for phones)
//   Tbl, THead, TBody, TFoot, Tr, Th, Td  -> MUI Table, TableHead, TableBody, TableFooter, TableRow, TableCell
//   Block    <div>/<section> with card / note / row class -> MUI Paper / Alert / Stack (else Box)
//   Tag      <span className="tag …">     -> MUI Chip (ok = green, warn = orange, acc/bad = red, mute = grey)
//   H1 H2 H3 P                            -> MUI Typography
//   Lbl      <label className="f|chk">    -> MUI FormControl (label)
//
// Class names are kept on the MUI components, so styles/theme.css can still fine-tune layout.

import React, { forwardRef } from 'react';
import {
  Button, ButtonBase, Link, OutlinedInput, Checkbox, Radio, NativeSelect,
  Table, TableHead, TableBody, TableFooter, TableRow, TableCell,
  Paper, Alert, Stack, Box, Chip, Typography, FormControl,
} from '@mui/material';

// does a className string contain this word? has('btn sm a', 'sm') -> true
export const has = (className, word) => (' ' + (className || '') + ' ').includes(' ' + word + ' ');

// ---------- buttons and links ----------
function buttonLook(className) {
  const contained = has(className, 'p') || has(className, 'a') || has(className, 'g');
  return {
    variant: contained ? 'contained' : 'outlined',
    color: has(className, 'g') ? 'success' : has(className, 'a') ? 'secondary' : 'primary',
    size: has(className, 'sm') ? 'small' : 'medium',
  };
}

// how a plain HTML <button> places its content: one block after another (the browser centres the text
// unless the card's CSS says text-align: left)
const NATIVE_BUTTON_FLOW = { display: 'inline-block', alignItems: 'initial', justifyContent: 'initial', verticalAlign: 'middle', font: 'inherit' };

export const Btn = forwardRef(function Btn({ className = '', children, ...rest }, ref) {
  if (!has(className, 'btn')) {
    // A clickable card / tab / menu row: MUI ButtonBase without MUI's button look.
    // ButtonBase normally lays its content out in one centred row (display: inline-flex). These buttons were
    // designed as normal HTML buttons, where content flows top to bottom (title, then count, then status).
    // NATIVE_BUTTON_FLOW restores that; a class in theme.css that sets its own display (flex, grid…) still wins.
    return <ButtonBase ref={ref} className={className} disableRipple sx={NATIVE_BUTTON_FLOW} {...rest}>{children}</ButtonBase>;
  }
  return <Button ref={ref} className={className} {...buttonLook(className)} {...rest}>{children}</Button>;
});

export const Lnk = forwardRef(function Lnk({ className = '', children, ...rest }, ref) {
  if (has(className, 'btn')) return <Button ref={ref} className={className} {...buttonLook(className)} {...rest}>{children}</Button>;
  return <Link ref={ref} className={className || undefined} underline="hover" {...rest}>{children}</Link>;
});

// ---------- form inputs ----------
// Props MUI's OutlinedInput handles itself; everything else (min, max, step, aria-*, data-*, title,
// onKeyDown …) is passed to the real <input> element through inputProps.
const OWN = ['value', 'defaultValue', 'onChange', 'type', 'disabled', 'readOnly', 'id', 'name', 'placeholder', 'autoFocus'];
function splitProps(props) {
  const own = {}; const input = {};
  Object.keys(props).forEach((k) => { if (OWN.includes(k)) own[k] = props[k]; else input[k] = props[k]; });
  return { own, input };
}
// width-type styles go on the outer MUI box, the rest (textAlign …) on the <input> itself
function splitStyle(style) {
  const { width, minWidth, maxWidth, flex, margin, marginTop, marginLeft, gridColumn, ...inner } = style || {};
  return { outer: { width, minWidth, maxWidth, flex, margin, marginTop, marginLeft, gridColumn }, inner };
}

export const Inp = forwardRef(function Inp({ type = 'text', className, style, ...props }, ref) {
  if (type === 'checkbox' || type === 'radio') {
    const { checked, defaultChecked, onChange, disabled, id, name, value, readOnly, ...rest } = props;
    const Ctl = type === 'checkbox' ? Checkbox : Radio;
    return (
      <Ctl inputRef={ref} size="small" className={className} style={style} checked={checked} defaultChecked={defaultChecked}
        onChange={onChange} disabled={disabled} id={id} name={name} value={value} sx={{ p: 0.5 }}
        inputProps={{ readOnly, ...rest }} />
    );
  }
  if (type === 'file') {
    // MUI has no file box: the usual MUI pattern is a Button that opens a hidden file input
    return (
      <Button component="label" size="small" variant="outlined" className={className} style={style}>
        {props['aria-label'] || 'Choose file'}
        <input ref={ref} type="file" hidden {...props} />
      </Button>
    );
  }
  if (type === 'hidden') return <input ref={ref} type="hidden" {...props} />;
  const { own, input } = splitProps(props);
  const { outer, inner } = splitStyle(style);
  return (
    // fullWidth: text boxes fill their column, as in the earlier design – unless the page gives a width
    <OutlinedInput inputRef={ref} size="small" type={type} className={className} fullWidth={!outer.width} sx={{ bgcolor: 'background.paper', ...outer }}
      {...own} inputProps={{ ...input, style: inner }} />
  );
});

export const TextArea = forwardRef(function TextArea({ className, style, rows = 3, ...props }, ref) {
  const { own, input } = splitProps(props);
  const { outer, inner } = splitStyle(style);
  return (
    <OutlinedInput inputRef={ref} multiline minRows={rows} className={className} fullWidth={!outer.width}
      sx={{ bgcolor: 'background.paper', ...outer }} {...own} inputProps={{ ...input, style: inner }} />
  );
});

export const NativeSel = forwardRef(function NativeSel({ className, style, children, value, defaultValue, onChange, disabled, ...rest }, ref) {
  const { outer, inner } = splitStyle(style);
  return (
    <NativeSelect inputRef={ref} className={className} value={value} defaultValue={defaultValue} onChange={onChange} disabled={disabled}
      fullWidth={!outer.width} input={<OutlinedInput size="small" fullWidth={!outer.width} sx={{ bgcolor: 'background.paper', ...outer }} />} inputProps={{ ...rest, style: inner }}>
      {children}
    </NativeSelect>
  );
});

// ---------- tables ----------
export const Tbl = forwardRef(function Tbl(props, ref) { return <Table ref={ref} size="small" {...props} />; });
export const THead = forwardRef(function THead(props, ref) { return <TableHead ref={ref} {...props} />; });
export const TBody = forwardRef(function TBody(props, ref) { return <TableBody ref={ref} {...props} />; });
export const TFoot = forwardRef(function TFoot(props, ref) { return <TableFooter ref={ref} {...props} />; });
export const Tr = forwardRef(function Tr({ className, ...rest }, ref) {
  return <TableRow ref={ref} className={className} hover={has(className, 'click')} {...rest} />;
});
// "n" = number column, right-aligned
export const Th = forwardRef(function Th({ className, ...rest }, ref) {
  return <TableCell ref={ref} component="th" variant="head" className={className} align={has(className, 'n') ? 'right' : undefined} {...rest} />;
});
export const Td = forwardRef(function Td({ className, ...rest }, ref) {
  return <TableCell ref={ref} className={className} align={has(className, 'n') ? 'right' : undefined} {...rest} />;
});

// ---------- blocks ----------
const NOTE_LOOK = (c) => (has(c, 'ok') ? 'success' : has(c, 'bad') ? 'error' : has(c, 'i') ? 'info' : 'warning');

export const Block = forwardRef(function Block({ as = 'div', className = '', children, ...rest }, ref) {
  if (has(className, 'note')) return <Alert ref={ref} severity={NOTE_LOOK(className)} className={className} {...rest}>{children}</Alert>;
  if (has(className, 'card') || has(className, 'hl')) return <Paper ref={ref} component={as} variant="outlined" className={className} {...rest}>{children}</Paper>;
  if (has(className, 'row')) return <Stack ref={ref} component={as} direction="row" className={className} {...rest}>{children}</Stack>;
  return <Box ref={ref} component={as} className={className || undefined} {...rest}>{children}</Box>;
});
export const Section = forwardRef(function Section(props, ref) { return <Block ref={ref} as="section" {...props} />; });

const TAG_LOOK = (c) => (has(c, 'ok') ? 'success' : has(c, 'warn') ? 'warning' : has(c, 'acc') || has(c, 'bad') ? 'error' : has(c, 'mute') ? 'default' : 'primary');
export const Tag = forwardRef(function Tag({ className = '', children, ...rest }, ref) {
  if (!has(className, 'tag')) return <Box ref={ref} component="span" className={className || undefined} {...rest}>{children}</Box>;
  return <Chip ref={ref} component="span" size="small" variant="outlined" color={TAG_LOOK(className)} className={className} label={children} {...rest} />;
});

// ---------- text ----------
export const H1 = forwardRef(function H1(props, ref) { return <Typography ref={ref} variant="h5" component="h1" {...props} />; });
export const H2 = forwardRef(function H2(props, ref) { return <Typography ref={ref} variant="h6" component="h2" {...props} />; });
export const H3 = forwardRef(function H3(props, ref) { return <Typography ref={ref} variant="subtitle1" component="h3" {...props} />; });
export const P = forwardRef(function P(props, ref) {
  if (has(props.className, 'note')) return <Block ref={ref} {...props} />; // <p className="note …"> -> MUI Alert
  // variant "inherit" keeps the surrounding text size; my: '1em' = the normal paragraph spacing
  // (classes such as .sub or .small in theme.css can still change it)
  return <Typography ref={ref} variant="inherit" component="p" sx={{ my: '1em' }} {...props} />;
});

// <label className="f"> (field with caption) and <label className="chk"> (checkbox with text)
export const Lbl = forwardRef(function Lbl({ className, children, ...rest }, ref) {
  // FormControl stacks its content in a column; a checkbox row (.chk) needs the tick box BESIDE its text
  const sideBySide = has(className, 'chk');
  return <FormControl ref={ref} component="label" className={className} sx={sideBySide ? { flexDirection: 'row' } : undefined} {...rest}>{children}</FormControl>;
});
