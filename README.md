# HMWSSB Works Management – React frontend (prototype)

A web application for the **Hyderabad Metropolitan Water Supply & Sewerage Board (HMWSSB) Works Module**, built from the HMWSSB tender document. It covers the full life of a work:

| Module | In plain words |
|---|---|
| **Module I – Estimates, sanctions, tendering** | The Manager prepares an estimate. It goes up the officers for approval, gets AS and TS, then a BOQ, a tender, an LOA / Work Order, Schedule A and finally a signed agreement. |
| **Module II – Execution & billing** | Measurements are recorded in the e-MBook. They are checked by DGM / GM / CGM, along with safety (SPT), quality checks and materials. Bills are then made and paid. |
| **Module III – Contract management** | Working estimate, deviation statement, extension of time (EOAT), price adjustment, work done estimate and work slip (closes the work). |

Built with **React 18 + Material UI (MUI v6)** and Vite. This is a **frontend prototype**: there is no backend, database or API. All data is local – JSON files from the client's own workbooks, plus sample works kept in your browser.

---

## 1. Quick start

You need **Node.js 18 or newer** (check with `node -v`).

```bash
npm install          # download the packages (first time only) – includes Material UI (@mui/material, @emotion)
npm run dev          # start the app  ->  open http://localhost:5174
```

**Logging in:** type any user ID and password, then pick a role (Manager, DGM, GM, CGM, Director, CDC, Finance, MD, ENC, Admin, SPT, Agency …). Each role sees its own menu items and pending work. The Admin role asks for an OTP, which is shown on the login screen in this prototype.

Other commands:

```bash
npm run build          # production build into dist/ (copy it to any web server)
npm run preview        # serve the dist/ build locally to check it
npm run build:single   # one self-contained file: dist-single/index.html (opens offline by double-click)
```

**Start again with clean sample data:** Administration → **Reset demo data**.

---

## 2. A first walk-through (Module I, about 5 minutes)

1. Log in as **Manager** → **Proposals & Estimates → New Estimate**. Go through the 8 tabs: Work Details → Work Report → Estimate → Abstract → General Abstract → Seigniorage → GIS Site Map → Documents & Submit. The Lead Chart is inside Work Report. Estimate tabs can be opened in any order, with validation at submission.
2. Attach the covering letter and the specification report, then **Submit**. The proposal gets an ID such as `WM/2026-27/0001`.
3. Open **Approvals & Sanctions → AS / TS · Tender · LOA** and select the proposal. DGM forwards new proposals to TO. Sign in as TO to review rates and forward to GM. From GM, the approval chain continues through CGM → Director → CDC → Finance → MD → FCN → AS → TS.
4. After TS, look at **Tendering & Contracts**: **BOQ & Tenders**, then **Bids & LOA / Work Orders**, then **Schedule A & Agreements**.
5. After the agreement is concluded, the work moves to **Execution & Billing** (Module II).

---

## 3. Folder overview

```
src/
  main.jsx                 starts the app (mounts <App/> inside the StoreProvider)
  App.jsx                  page list (routes) + layout: header, side menu, footer
  theme/theme.js           Material UI theme: colours, fonts, default look of buttons / tables / chips (like Theme.js)
  styles/theme.css         layout CSS (page grid, side menu, cards spacing) that fine-tunes the MUI components
  assets/                  logos

  services/                everything that touches storage or data files (like Services/ in the Analogics app)
    storageService.js      load / save / clear the app state in localStorage (swap for API calls later)
    dataService.js         list of every local JSON data file and where it came from
  state/store.jsx          app-wide state (React context): useStore() gives S, update(), toast() …
  data/                    local JSON master data extracted from the client's Excel workbooks

  lib/                     plain JavaScript rules – no screens, easy to test and to move to a backend
    constants.js           roles, approval steps, document checklist, statuses
    estimate.js            estimate engine: quantities, rates, abstract, seigniorage, lead chart, General Abstract
    workflow.js            approval rules: who acts at each step, MD/Govt route, LOA rule, checks
    revisions.js           estimate revisions: snapshot at each submission + item-wise comparison
    tender.js              BOQ / bids / LOA / Schedule A / agreement helpers, agency checks
    execution.js           Module II and III rules: Schedule A, e-MBook checks, bills, deviation, EOAT, price adjustment
    masters.js, catalogue.js, rates.js …   master data helpers
    seed.js, seedExec.js   sample proposals and works under execution
    notify.js              notification centre (pending, overdue, missing documents, BG, hazards)
    export.js, format.js   Excel (CSV) / Word / print export; Indian number and date formats

  components/              small reusable pieces used by many pages
    ui/index.jsx           MUI building blocks used everywhere: Btn (Button), Inp (OutlinedInput / Checkbox),
                           NativeSel (NativeSelect), Tbl/Tr/Th/Td (Table), Block (Paper / Alert / Stack),
                           Tag (Chip), H1/H2/H3/P (Typography), Lbl (FormControl)
    Layout.jsx             header (MUI AppBar), side menu (MUI List + Collapse, NAV list), footer
    common.jsx             Kpi (MUI Card), Field (FormControl + FormLabel), Select, StatusTag, Exportable, Toast (Snackbar)
    Drill.jsx              the slide-in "details" panel (MUI Drawer) opened by clicking numbers and rows
    DocModal.jsx           generated documents in an MUI Dialog (the document itself is plain HTML so it prints well)
    Guide.jsx              page tips and walkthroughs

  pages/                   one folder per area of the menu
    dashboard/             Dashboard (Module I / II / III content, execution sections), GIS Map, Reports & Registers
    proposals/             All Proposals
    estimate/              New Estimate – the 8 steps (one file per step)
    approvals/             My Pending Approvals, AS / TS · Tender · LOA (Workflow.jsx)
    tender/                BOQ & Tenders, Bids & LOA / Work Orders, Schedule A & Agreements, Agencies
    masters/               Rate Masters, Master Data – Rate Analysis, New Data / OD / Quotations
    execution/             Module II: e-MBook, Safety & SPT, Quality, Materials, Bills
    contract/              Module III: Working Estimate, Deviation, EOAT, Price Adjustment, Work Slip
    library/  admin/  auth/   Technical Library, Administration, Login

scripts/                   Node scripts that rebuild src/data/*.json from the client's Excel files
```

**How the screens use Material UI (for beginners):** pages are written with the small components from
`components/ui/index.jsx`. They take simple class names and turn them into MUI components:

```jsx
<Btn className="btn sm a" onClick={save}>Save</Btn>   // MUI Button: small (sm), contained orange (a)
<Tag className="tag ok">Approved</Tag>                // MUI Chip, green
<Block className="note i">Tip text</Block>            // MUI Alert, info
<Block className="card">…</Block>                     // MUI Paper (outlined card)
<Tbl><THead><Tr><Th>Item</Th></Tr></THead> …</Tbl>    // MUI Table
<Inp type="number" value={q} onChange={…} />         // MUI OutlinedInput
```

Button look: `p` = primary blue, `a` = accent orange, `g` = green, `sm` = small, no letter = outlined.
Chip / alert colour: `ok` green, `warn` amber, `acc` / `bad` red, `i` info blue, `mute` grey.
To change colours or fonts for the whole app, edit `theme/theme.js`.

**How a page works (for beginners):**

```jsx
const { S, update, toast } = useStore();          // S = all app data
update((s) => { s.proposals[0].name = 'New'; });  // change a copy; it is saved automatically
toast('Saved');                                   // small message at the bottom
```

Navigation uses the URL hash: `#dashboard`, `#estimate`, `#tenders` … The list of pages is the `PAGES` object in `App.jsx`, and the menu is the `NAV` list in `components/Layout.jsx`.

**To add a page:**
1. Create `pages/<area>/MyPage.jsx`.
2. Add it to `PAGES` in `App.jsx`.
3. Add a menu item to `NAV` in `components/Layout.jsx`.

---

## 4. The modules in plain language

**Choosing a module.** The Dashboard banner has three buttons: **Module I**, **Module II** and **Module III**.
The choice is saved in the browser and decides:

- the side menu – Dashboard, Rate Masters, Technical Library and Administration are always there; the other
  menu groups show only the screens of the chosen module,
- the cards and tables on the Dashboard (in Modules II and III this includes progress by work, safety,
  billing, monthly payments, insights and deviations – there is no separate Execution Dashboard page),
- the notifications in the bell (alerts of the other modules are only counted),
- the subtitle under "HMWSSB Works Management" in the header.

A screen of another module never opens while a module is chosen. A typed address or the browser Back button
shows a short "Not part of this module" note with a **Switch** button instead. A button or row that clearly
leads to another module (for example **Open e-MBook & execution (Module II)** after the agreement) switches the
module first and says so. The module list is in `src/lib/modules.js`.

### Module I – Estimates, sanctions and tendering

| Menu | What you do there |
|---|---|
| Rate Masters → **SoR & Master Data** | Look up SoR 2025-26 rates, monthly rates, conveyance, seigniorage, labour, hire, centering, allowances, statutory additions. |
| Rate Masters → **Master Data – Rate Analysis** | See how each Standard Data rate is built up (855 items from the client's PH Data and Buildings Data sheets), with **versions by month**. Items approved by the ENC are added in the month they were approved. |
| Rate Masters → **New Data / OD / Quotations** | Raise a rate for an item not in the SoR (Observed Data template, or at least 3 sealed quotations with GST checks). It is approved up to the ENC (Level 6) and then usable in every estimate. |
| Proposals & Estimates → **New Estimate** | The 8-step estimate. The lead chart can be edited; every change is logged and the DGM sees it. "Generate items" in the pipeline quick-add replaces an identical set instead of duplicating it. |
| Approvals & Sanctions → **My Pending Approvals** | Everything waiting for you, with days pending and "Overdue" marks. |
| Approvals & Sanctions → **AS / TS · Tender · LOA** | Approve, return or reject at each of the 15 steps, with time-stamped DSC records. It shows the **estimate revisions**: what changed each time a returned proposal was corrected and re-submitted. |
| Tendering & Contracts → **BOQ & Tenders / Bids & LOA / Schedule A & Agreements / Agencies** | BOQ register and download, bid comparison (L1), LOA / Work Order register, Schedule A, agreement register with completion dates, agency master (GST / PAN checks). |

### Module II – Execution and billing
e-MBook issue (Manager → DGM → GM, only with AS / TS), geo-tagged measurements against Schedule A, agency acceptance, DGM 100% check, GM / CGM random checks with strike-off corrections, SPT safety forms / hazards / penalties / SLA, in-house and third-party QC, IMS gate-pass reconciliation, part and final bills with deductions, BG alerts, FSD release on completion and **EMD release after the 2-year defect liability period**.

### Module III – Contract management
Working estimate (work done + work to be done), deviation statement (items beyond 10% need a justification), EOAT with or without fine (1st extension by GM / CGM, later ones higher up), price adjustment (only for works of ₹50 lakh or more, 18 months or longer, and no EOAT with fine), work done estimate and work slip (closes the work).

---

## 5. Where the data comes from

| File | Contents | Rebuild with |
|---|---|---|
| `src/data/sor-master-2025-26.json` | SoR 2025-26, 3,311 items | `npm run extract-rates -- "<SoR / Data workbook.xls>"` |
| `src/data/rates-2025-26.json` | estimate item rates, lead chart, seigniorage, conveyance slabs | same script |
| `src/data/rate-analysis-2025-26.json` | 855 rate analyses (Master Data) | `npm run extract-analysis -- "<Data_2025-26_July2025.xls>"` |
| `src/data/estimate-templates-2025-26.json`, `hire-centering-2025-26.json` | templates, hire and centering charges | – |

Sample proposals, works under execution, agencies, users and bidders are **demonstration data** (`lib/seed.js`, `lib/seedExec.js`, `lib/masters.js`).

---

## 6. What this prototype does not include

- **No backend, database or API.** Data stays in the browser (localStorage). Replace `services/storageService.js` with API calls when the backend is ready.
- **Integrations are simulated:** DSC / e-Sign, GIS server, IMS (stores), Finance / ERP, e-procurement, SMS / email.
- **Material UI:** all screens use MUI components (v6). Only the printable documents (DocModal, Library text) stay plain HTML on purpose, so Print / PDF / Word copies keep their look.
- Rules marked "to be confirmed with HMWSSB" (deduction rates, penalty amounts, price indices) use sample values.

## 7. Rules used (editable, to be confirmed with HMWSSB)

- Trench width = pipe dia + 0.6 m (DI); depth by diameter; BT 10%, CC 10%, hard rock 8% of length (from the client's model estimate).
- Lead chart: conveyance − 13.615% OH + basic + blasting + crushing + loading / unloading + 10.615% OH & CP (matches the client's Lead Chart sheet).
- Seigniorage: G.O.Ms.No.14 rates + SMET 30% + DMET 2% + 10% LS.
- General Abstract: GST 18%, labour cess 1%, NAC 0.1%, TPI 0.5%, contingencies 1%, rounding up.
- Note approval: MD up to ₹5 Cr, Government above. LOA by the Director when the value is above ₹10 lakh, otherwise a Work Order.
- EMD 1% of ECV, FSD 2.5% of contract value. EMD is released 2 years after completion (defect liability period).
- Bills: IT TDS 2%, GST TDS 2%, labour cess 1%, seigniorage pro-rata, unrecovered penalties.
- GM test checks pick about 25% and CGM super checks about 12% of e-MBook entries at random.
