// Labour / material / machinery share of each SoR item (percent of the item rate).
// Derived from the rate analyses in the SoR 2025-26 data workbook (July 2025):
// sheet "PH Data" for public-health items and sheet "Buildings Data" for earthwork and concrete.
// Area allowance (40% on labour) is counted as labour; testing and hire charges as machinery.
// Items without an analysis in the workbook use a sample share and are marked 'sample'.
// [labour %, material %, machinery %, source]

const PH = 'PH Data';
const BLD = 'Buildings Data';
const SUPPLY = 'Supply rate (material)';
const SAMPLE = 'sample';

export const LMM = {
  // pipes and specials – supply rates are wholly material
  di_k7: [0, 100, 0, SUPPLY], di_k9: [0, 100, 0, SUPPLY], hdpe_sup: [0, 100, 0, SUPPLY],
  rcc_np2: [0, 100, 0, SUPPLY], rcc_np3: [0, 100, 0, SUPPLY], rcc_np4: [0, 100, 0, SUPPLY],
  ms_pipe: [0, 100, 0, SUPPLY], gasket: [0, 100, 0, SUPPLY], ci_spec: [0, 100, 0, SUPPLY],
  di_taper: [0, 100, 0, SUPPLY], di_tee: [0, 100, 0, SUPPLY], di_bend: [0, 100, 0, SUPPLY],
  di_collar: [0, 100, 0, SUPPLY], mj_collar: [0, 100, 0, SUPPLY], fl_socket: [0, 100, 0, SUPPLY],
  fl_spigot: [0, 100, 0, SUPPLY], mh_cover: [0, 100, 0, SUPPLY], sv_di: [0, 100, 0, SUPPLY], bfv_di: [0, 100, 0, SUPPLY],
  // laying, jointing and valves – PH Data analyses
  low_di: [100, 0, 0, PH + ' · PHE-LCIS-1'],
  jnt_rg: [65, 0, 35, PH + ' · PHE-JCIR-4'],
  jnt_fl: [14, 81, 5, PH + ' · PHE-JCIF-5'],
  low_rcc: [56, 33, 11, PH + ' · PHE-LRCS-6'],
  lay_small: [79, 0, 21, PH + ' · PHE-LJUP-11'],
  lay_hdpe: [74, 5, 21, PH + ' · PHE-LJHE-12'],
  swg_redo: [26, 74, 0, PH + ' · PHE-LJSW-13'],
  low_sv: [100, 0, 0, PH + ' · PHE-CISV-15'],
  fix_av: [100, 0, 0, 'PHE SoR item 17 (labour only)'],
  fix_dav: [100, 0, 0, 'PHE SoR item 18 (labour only)'],
  uproot: [89, 11, 0, PH + ' · PHE-URCI-19'],
  cut_di: [100, 0, 0, PH + ' · PHE-CCIP-23'],
  hsc_tap: [100, 0, 0, PH + ' · PHE-DTCI-24'],
  shoring: [8, 92, 0, PH + ' · PHE-SHST-25'],
  barric: [25, 75, 0, PH + ' · PHE-BHLW-26'],
  rock_nb: [100, 0, 0, PH + ' · PHE-EXRW-33'],
  // earthwork and concrete – Buildings Data analyses
  ew_man: [100, 0, 0, BLD + ' · BLD-CSTN-2 (a)'],
  ew_mech: [27, 0, 73, BLD + ' · BLD-CSTN-2-2'],
  rock_bl: [75, 4, 21, BLD + ' · BLD-CSTN-2-6'],
  refill: [100, 0, 0, BLD + ' · BLD-CSTN-2-9 (refilling)'],
  gravel: [37, 63, 0, BLD + ' · BLD-CSTN-2-9 (gravel)'],
  qdust: [37, 63, 0, BLD + ' · as gravel filling'],
  pcc148: [30, 59, 11, BLD + ' · BLD-CSTN-3-5'],
  pcc136: [40, 60, 0, BLD + ' · BLD-CSTN-3-10'],
  pcc124: [37, 63, 0, BLD + ' · BLD-CSTN-3-1'],
  // no analysis in the workbook – sample shares
  bt_cut: [40, 0, 60, SAMPLE], cc_cut: [40, 0, 60, SAMPLE], wbm_cut: [60, 0, 40, SAMPLE],
  carting: [10, 0, 90, SAMPLE], bail5: [30, 10, 60, SAMPLE],
  vc_200: [35, 62, 3, SAMPLE], vc_400: [35, 62, 3, SAMPLE], mh_pre: [20, 78, 2, SAMPLE],
  mh_raise: [55, 45, 0, SAMPLE], dummy: [15, 85, 0, SAMPLE], hsc_mdpe: [30, 70, 0, SAMPLE],
};

const GROUP_DEFAULT = [35, 55, 10, SAMPLE];

// Shares as fractions plus the source; items added through rate requests fall back to a sample split.
export function lmmOf(item) {
  const v = LMM[item] || GROUP_DEFAULT;
  return { L: v[0] / 100, M: v[1] / 100, P: v[2] / 100, src: v[3] };
}

// Split an amount into labour / material / machinery (rounded to paise; the remainder goes to material).
export function splitAmt(item, amt) {
  const s = lmmOf(item);
  const L = Math.round(amt * s.L * 100) / 100;
  const P = Math.round(amt * s.P * 100) / 100;
  return { L, M: Math.round((amt - L - P) * 100) / 100, P };
}