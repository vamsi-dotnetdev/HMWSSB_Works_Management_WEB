// Reference lists used across the application.
// In the production system most of these come from the backend (masters / configuration tables).

export const HEADS = ['Budget', 'AMS', 'LOC', 'Projects', 'Transmission', 'Electrical', 'Other O&M works', 'Stores', 'SWC works (DCW)', 'SPT'];

// User roles in hierarchy order, as per tender 2.1.3.1 (approval levels) and 2.2.1.1 (role logins).
// [key, name shown in dropdowns, short description]
// The first 8 are the officer hierarchy (Level 1 upwards); the rest are departments and outside users.
// Officer Levels 5, 7 and 8 are not defined in the tender, so Director, ED and MD / JMD carry no level number.
export const ROLES = [
  ['Manager', 'Manager (Level 1)', 'Officer Level 1'],
  ['DGM', 'DGM (Level 2)', 'Officer Level 2'],
  ['GM', 'GM (Level 3)', 'Officer Level 3'],
  ['CGM', 'CGM (Level 4)', 'Officer Level 4'],
  ['Director', 'Director', 'Director'],
  ['ENC', 'Engineer-in-Chief (Level 6)', 'Officer Level 6'],
  ['ED', 'Executive Director', 'Executive Director'],
  ['MD', 'MD / JMD', 'Managing Director'],
  ['TO', 'TO (Technical Officer)', 'Technical review before GM'],
  ['CDC', 'CDC (Feasibility)', 'Feasibility clearance'],
  ['Finance', 'Finance Department', 'Finance'],
  ['Admin', 'IT Administrator', 'System Administrator'],
  ['Agency', 'Contractor (Agency)', 'Agency login'],
  ['SPT', 'SPT – Safety Protection Team', 'Safety & QC app'],
  ['QC', 'Third-party QC agency', 'External QC'],
];
export const OFFICER_COUNT = 9; // ROLES.slice(0, OFFICER_COUNT) = officer hierarchy

// Which measurement fields are allowed for each unit (No. × L × B × D)
export const DIMS = { Cum: 'NLBD', Sqm: 'NLB', Rmt: 'NL' };
// accepts the item (catalogue items carry their own allowed fields) or a unit
export const dimsOf = (u) => (u && typeof u === 'object' ? u.dims || DIMS[u.u] || 'N' : DIMS[u] || 'N');

// Default trench depth (m) by DI pipe diameter (mm) – editable on screen
export const DEPTH = { 80: 1.0, 100: 1.0, 150: 1.0, 200: 1.1, 250: 1.2, 300: 1.25, 350: 1.3, 400: 1.4, 450: 1.45, 500: 1.5, 600: 1.6 };

export const PIPES = [
  { id: 'di_k7', label: 'DI K7 pipe (IS 8329)', kind: 'di' },
  { id: 'di_k9', label: 'DI K9 pipe (IS 8329)', kind: 'di' },
  { id: 'hdpe_sup', label: 'HDPE PE-100 pipe, 6 kg/cm²', kind: 'hdpe' },
  { id: 'lay_small', label: 'PVC / HDPE / MDPE small-bore line (laying)', kind: 'small' },
];

export const STAT0 = [
  { k: 'gst', n: 'GST on works contract', p: 18, part: 2, on: true, eff: '2025-26' },
  { k: 'cess', n: 'Labour cess', p: 1, part: 2, on: true, eff: '2025-26' },
  { k: 'nac', n: 'NAC', p: 0.1, part: 3, on: true, eff: '2025-26' },
  { k: 'tpi', n: 'Third-party inspection charges', p: 0.5, part: 3, on: true, eff: '2025-26' },
  { k: 'cont', n: 'Price adjustment & physical contingencies', p: 1, part: 3, on: true, eff: '2025-26' },
];

// [title, mandatory, system-generated kind]
export const PROPOSAL_TYPES = ['Sewerage', 'Water', 'Electrical', 'IT', 'General'];

export const DOCS = [
  ['Covering letter', 1], ['Representation of public / public representatives', 0], ['Specification report with MCC / Non-MCC complaint information', 1],
  ['GIS-based layout plan', 1, 'gis'], ['Site photographs', 0], ['Cross-sections for pipelines and roads', 0], ['Longitudinal section with levels', 0], ['Designs', 0],
  ['', 0, 'retired'],
  ['Detailed & abstract estimates with seigniorage and General Abstract', 1, 'auto'], ['NOCs – R&B, GHMC, CRMP road cutting, electricity, telecom', 0],
];

export const STEPS = [
  { t: 'Proposal Submitted', r: 'Manager' },
  { t: 'DGM Review', r: 'DGM' },
  { t: 'GM Review', r: 'GM' },
  { t: 'CGM Review', r: 'CGM' },
  { t: 'Director Review', r: 'Director' },
  { t: 'CDC Clearance', r: 'CDC' },
  { t: 'Finance Review', r: 'Finance' },
  { t: 'Administrative Note Approval', r: 'MD' },
  { t: 'Finance Concurrence (FCN)', r: 'Finance' },
  { t: 'Administrative Sanction (AS)', r: 'Director' },
  { t: 'Technical Sanction (TS)', r: 'GM' },
  { t: 'BOQ & Tender', r: 'GM' },
  { t: 'Tender Approval', r: 'Director' },
  { t: 'Schedule A Approval', r: 'GM' },
  { t: 'Signed Agreement', r: 'Manager' },
];

export const STATUS = ['Draft', 'Under review – DGM', 'Under review – GM', 'Under review – CGM', 'Under review – Director', 'Pending CDC feasibility', 'Pending budget check', 'Pending MD / Govt approval', 'Approved – FCN pending', 'AS pending', 'AS accorded – TS pending', 'TS accorded – BOQ & tender', 'Tender called', 'LOA / WO issued', 'Schedule A approved', 'Agreement concluded'];

export const STEP_VERB = ['Submit', 'Recommend', 'Recommend', 'Forward', 'Forward', 'Give feasibility clearance', 'Confirm budget', 'Approve note', 'Issue FCN', 'Accord AS', 'Accord TS', 'Approve BOQ & call tender', 'Approve tender & issue LOA / WO', 'Approve Schedule A', 'Conclude agreement'];

export const GROUPS = ['Draft', 'Under approval', 'AS / TS', 'Tendering', 'Agreement'];
export const GCOL = ['#9fb6c9', '#0f68c9', '#16a34a', '#f97316', '#0b3d91'];
export const stageGroup = (s) => (s === 0 ? 'Draft' : s <= 8 ? 'Under approval' : s <= 10 ? 'AS / TS' : s <= 13 ? 'Tendering' : 'Agreement');

export const HCOL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];

export const RQ_CHAIN = ['Requested', 'DGM review', 'GM review', 'CGM review', 'Director review', 'ENC approval (Level 6)', 'Published to all engineers'];

export const EST_STEPS = ['Work Details', 'Work Report', 'Estimate', 'Abstract', 'General Abstract', 'Seigniorage', 'GIS Site Map', 'Documents & Submit'];

export const TEMPLATES = ['Civil works up to ₹50 lakh – percentage basis', 'Civil works above ₹50 lakh – percentage basis', 'Civil works – services basis', 'Electrical works – percentage basis', 'Stores – supply', 'IT – services'];

export const ICONS = {"inbox": "<path d=\"M22 12h-6l-2 3h-4l-2-3H2\"/><path d=\"M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z\"/>", "doc": "<path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z\"/><path d=\"M14 3v6h6\"/>", "shield": "<path d=\"M9 12l2 2 4-4\"/><path d=\"M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z\"/>", "gavel": "<path d=\"M14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8\"/>", "pipe": "<path d=\"M2 9h6v6H2zM8 11h8M16 9h6v6h-6zM8 13h8\"/>", "pen": "<path d=\"M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z\"/>"};

export const I18N = {"te": {"Dashboard": "డాష్‌బోర్డ్", "Executive Dashboard": "ఎగ్జిక్యూటివ్ డాష్‌బోర్డ్", "Reports & Registers": "నివేదికలు & రిజిస్టర్లు", "Proposals & Estimates": "ప్రతిపాదనలు & అంచనాలు", "All Proposals": "అన్ని ప్రతిపాదనలు", "New Estimate": "కొత్త అంచనా", "Approvals & Sanctions": "ఆమోదాలు & మంజూరులు", "AS / TS · Tender · LOA": "AS / TS · టెండర్ · LOA", "Rate Masters": "ధరల మాస్టర్లు", "SoR & Master Data": "SoR & మాస్టర్ డేటా", "New Data / OD / Quotations": "కొత్త డేటా / OD / కొటేషన్లు", "Technical Library": "సాంకేతిక గ్రంథాలయం", "SoR, G.O.s & Templates": "SoR, జీవోలు & టెంప్లేట్లు", "Execution Dashboard": "అమలు డాష్‌బోర్డ్", "Execution & Billing": "అమలు & బిల్లింగ్", "e-MBook & Measurements": "e-MBook & కొలతలు", "Safety & SPT": "భద్రత & SPT", "Quality Control": "నాణ్యత నియంత్రణ", "Materials (IMS)": "సామగ్రి (IMS)", "Bills & Payments": "బిల్లులు & చెల్లింపులు", "Contract Management": "ఒప్పంద నిర్వహణ", "Working Estimate": "వర్కింగ్ అంచనా", "Deviation Statement": "విచలన నివేదిక", "Extension of Time (EOAT)": "గడువు పొడిగింపు (EOAT)", "Price Adjustment": "ధర సర్దుబాటు", "Work Done & Work Slip": "పూర్తైన పని & వర్క్ స్లిప్", "Administration": "పరిపాలన", "Users, Roles & Masters": "వినియోగదారులు, పాత్రలు & మాస్టర్లు"}, "ur": {"Dashboard": "ڈیش بورڈ", "Executive Dashboard": "ایگزیکٹو ڈیش بورڈ", "Reports & Registers": "رپورٹس اور رجسٹر", "Proposals & Estimates": "تجاویز اور تخمینے", "All Proposals": "تمام تجاویز", "New Estimate": "نیا تخمینہ", "Approvals & Sanctions": "منظوریاں", "AS / TS · Tender · LOA": "AS / TS · ٹینڈر · LOA", "Rate Masters": "نرخ ماسٹرز", "SoR & Master Data": "SoR اور ماسٹر ڈیٹا", "New Data / OD / Quotations": "نیا ڈیٹا / OD / کوٹیشنز", "Technical Library": "تکنیکی لائبریری", "SoR, G.O.s & Templates": "SoR، جی اوز اور ٹیمپلیٹس", "Execution Dashboard": "عملدرآمد ڈیش بورڈ", "Execution & Billing": "عملدرآمد اور بلنگ", "e-MBook & Measurements": "e-MBook اور پیمائش", "Safety & SPT": "حفاظت اور SPT", "Quality Control": "کوالٹی کنٹرول", "Materials (IMS)": "مواد (IMS)", "Bills & Payments": "بل اور ادائیگیاں", "Contract Management": "معاہدہ انتظام", "Working Estimate": "ورکنگ تخمینہ", "Deviation Statement": "انحراف بیان", "Extension of Time (EOAT)": "مدت میں توسیع (EOAT)", "Price Adjustment": "قیمت ایڈجسٹمنٹ", "Work Done & Work Slip": "مکمل کام اور ورک سلپ", "Administration": "انتظامیہ", "Users, Roles & Masters": "صارفین، کردار اور ماسٹرز"}};
