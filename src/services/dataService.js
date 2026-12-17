// Data service – one list of every local JSON data file the app uses (no API, no database).
//
// All files are in src/data/ and were extracted from the client's own workbooks by the scripts in
// /scripts. Pages should get master data through the lib/ helpers (lib/estimate.js, lib/catalogue.js …),
// which read these files; this list is here so a new developer can see at a glance what data exists
// and where it came from.

export const DATA_FILES = [
  { file: 'data/sor-master-2025-26.json', what: 'Schedule of Rates 2025-26 – 3,311 items (code, description, unit, rate)', from: 'SoR 2025-26 workbook (Annexure A)', script: 'npm run extract-rates' },
  { file: 'data/rates-2025-26.json', what: 'Item rates used by estimates, lead chart rows, seigniorage rates, conveyance slabs', from: 'Data 2025-26 (July 2025) workbook' },
  { file: 'data/estimate-templates-2025-26.json', what: 'HMWSSB estimate templates (KEY DATA MAIN)', from: 'Data 2025-26 workbook' },
  { file: 'data/hire-centering-2025-26.json', what: 'Machinery hire and centering charges', from: 'Data 2025-26 workbook' },
  { file: 'data/rate-analysis-2025-26.json', what: 'Master Data – 855 rate analyses (materials, labour, OH & CP, seigniorage factors)', from: 'PH Data and Buildings Data sheets', script: 'npm run extract-analysis' },
];

// Loads the big rate-analysis file only when it is needed (it is kept out of the first page load).
export const loadRateAnalysis = () => import('../data/rate-analysis-2025-26.json').then((m) => m.default || m);
