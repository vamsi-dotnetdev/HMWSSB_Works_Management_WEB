// Material UI theme – the one place for colours, fonts and default component settings
// (same idea as Theme.js in the Analogics projects). Colours match the HMWSSB blue look.
//
// Used in main.jsx:  <ThemeProvider theme={theme}> … </ThemeProvider>

import { createTheme } from '@mui/material/styles';

export const COLORS = {
  brand: '#1a73e8',   // HMWSSB blue – menu, primary buttons, links
  deep: '#1565d8',    // headings
  accent: '#e4572e',  // orange-red – main action buttons ("a" class), alerts
  ok: '#15803d',      // green – approve / done
  warn: '#a16207',    // amber – warnings, pending
  ink: '#102a4c',     // body text
  mute: '#5b6b80',    // secondary text
  line: '#d6e6fb',    // borders
  page: '#f1f7ff',    // page background
  soft: '#f4f9ff',    // table header background
};

const theme = createTheme({
  palette: {
    primary: { main: COLORS.brand, dark: COLORS.deep },
    secondary: { main: COLORS.accent },
    success: { main: COLORS.ok },
    warning: { main: '#d97706', dark: COLORS.warn },
    error: { main: '#c62828' },
    info: { main: COLORS.brand },
    background: { default: COLORS.page, paper: '#ffffff' },
    text: { primary: COLORS.ink, secondary: COLORS.mute },
    divider: COLORS.line,
  },
  typography: {
    fontFamily: '"Lexend","Noto Sans Telugu","Noto Naskh Arabic",system-ui,sans-serif',
    // Sizes below copy the app's design from before MUI, so pages keep the same spacing.
    // page title (H1 -> h5), card title (H2 -> h6), sub-heading (H3 -> subtitle1)
    h5: { fontWeight: 700, color: COLORS.deep, fontSize: 'clamp(24px, 2.6vw, 34px)', lineHeight: 1.1, letterSpacing: '-.01em', marginBottom: 6 },
    h6: { fontWeight: 600, fontSize: 18, lineHeight: 1.35, marginBottom: 12, color: COLORS.deep },
    subtitle1: { fontWeight: 600, fontSize: 15, lineHeight: 1.35, marginBottom: 8 },
    body2: { fontSize: 14 },
    button: { textTransform: 'none', fontWeight: 500 },
  },
  shape: { borderRadius: 8 },
  components: {
    // buttons: same height (40px, small 32px) and corners as the earlier design
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        // a style function (ownerState = the button's props) works in MUI v5 and v6 alike
        root: ({ ownerState }) => ({
          whiteSpace: 'nowrap', minHeight: 40, borderRadius: 10, padding: '6px 14px', lineHeight: 1.5, gap: 6,
          ...(ownerState.size === 'small' && { minHeight: 32, padding: '3px 10px', fontSize: 13 }),
        }),
      },
    },
    MuiPaper: { styleOverrides: { outlined: { borderColor: COLORS.line, borderRadius: 12 } } },
    // pop-up windows: 16px gap around them (MUI's default is 32px), as before – more room on phones
    MuiDialog: { styleOverrides: { paper: { margin: 16, maxHeight: 'calc(100% - 32px)' }, paperFullWidth: { width: 'calc(100% - 32px)' } } },
    // tables: cell padding 9px 10px and inherited text size, like before (MUI's default is 6px 16px)
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: COLORS.line, verticalAlign: 'top', fontSize: 'inherit', lineHeight: 1.45 },
        sizeSmall: { padding: '9px 10px' },
        head: { color: '#3d5573', fontWeight: 500, fontSize: 12.5, backgroundColor: '#f0f6fe', whiteSpace: 'nowrap' },
      },
    },
    // status tags: never cut long text with "…" (MUI's default), and sized like the earlier tags
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500, height: 'auto', minHeight: 22, borderRadius: 6, fontSize: 12, maxWidth: 'none', flexShrink: 0 }, // flexShrink 0: never squeezed under its text in a row
        label: { padding: '1px 8px', overflow: 'visible', textOverflow: 'clip' },
      },
    },
    // notes: no inner scrollbar (MUI's message area scrolls by default) and the earlier spacing
    MuiAlert: {
      styleOverrides: {
        root: { margin: '10px 0', fontSize: 13.5, padding: '2px 12px' },
        message: { overflow: 'visible', minWidth: 0, flex: 1, padding: '8px 0' },
        icon: { padding: '8px 0', marginRight: 10, fontSize: 20 },
      },
    },
    // text boxes and drop-downs: 15px text, 40px high, 10px side padding (as before)
    MuiInputBase: { styleOverrides: { root: { fontSize: 15 } } },
    // drop-downs: MUI keeps 32px on the right for the arrow, which cut text in narrow fields ("Department (a…").
    // '&&&&' is needed to beat MUI's own rule for this padding.
    MuiNativeSelect: { styleOverrides: { select: { '&&&&': { paddingRight: 26 } }, icon: { right: 4 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: COLORS.line, borderWidth: 1.5 },
        root: { borderRadius: 10 },
        // small inputs: 10px side padding (MUI uses 14px); style function instead of the deprecated inputSizeSmall key
        input: ({ ownerState }) => (ownerState.size === 'small' ? { padding: '8.5px 10px' } : {}),
      },
    },
  },
});

export default theme;
