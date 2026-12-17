// Texts of the in-app walkthrough (tender 2.6 Usability – Training and Support):
// one line for every KPI card, section and control the guide highlights.
// Keys are matched against the start of the card label / section heading (case-insensitive).

export const KPI_TEXT = [
  // Executive Dashboard
  ['pending with you', 'Items waiting for your role. Click to open them.'],
  ['under approval', 'Proposals between submission and Administrative Sanction, with their estimated value. Click to list them.'],
  ['administrative sanction', 'Value and number of works that have received AS. Click to list them.'],
  ['technical sanction', 'Works with TS accorded – the estimate is frozen for the BOQ. Click to list them.'],
  ['in tendering', 'Works at BOQ, tender, LOA or Schedule A stage. Click to list them.'],
  ['agreements concluded', 'Works with the signed agreement uploaded, ready for the e-MBook. Click to list them.'],
  // Dashboard – Module II and Module III cards
  ['measurements to check', 'e-MBook entries waiting for the DGM check, GM test check or CGM super check. Click to open the e-MBook.'],
  ['quality tests', 'In-house and third-party quality tests recorded, and failed tests that need a retest. Click to open Quality Control.'],
  ['working estimates', 'Working estimates approved and in approval. Click to open the Working Estimate page.'],
  ['deviations beyond 10%', 'Works with items more than 10% above or below the agreement. Click to open the Deviation Statement.'],
  ['extensions of time (eoat)', 'Extension requests pending and approved. Click to open EOAT.'],
  ['works completed', 'Works closed with an approved work slip, and work slips in approval. Click to open Work Done & Work Slip.'],
  // GIS map
  ['proposal / under approval', 'Works at proposal or approval stage, with their length on the map. Click to show only these on the map.'],
  ['sanctioned', 'Works sanctioned or in tendering. Click to show only these on the map.'],
  ['under execution', 'Works under execution. Click to show only these on the map.'],
  ['completed', 'Completed works. Click to show only these on the map.'],
  // Execution Dashboard
  ['works under execution', 'Works in progress, completed and not yet started. Click to see each work with its progress.'],
  ['open safety hazards', 'Open hazards and the works where measurements are blocked. Click to see each hazard.'],
  ['bills in approval', 'Bills in the approval chain and their net amount. Click to see the bills.'],
  ['paid to agencies', 'Net amount paid to agencies. Click to see the bills paid.'],
  // e-MBook / GIS step
  ['proposed pipeline length', 'Length of the route drawn on the map. It is used to generate the pipeline items.'],
  // Safety
  ['open hazards', 'Hazards not yet resolved. While one is open, measurements and bills are blocked. Click to see them.'],
  ['sla', 'Days taken by the agency against the SLA of the citizens charter. Click to see the working.'],
  ['penalties', 'Penalties imposed on the agency; they are recovered in the next bill. Click to see them.'],
  ['contractor safety rating', 'Star rating from hazards, penalties and SLA. Click to see how it is worked out.'],
  // Quality
  ['in-house tests', 'Tests by department engineers. Click to see each test.'],
  ['third-party inspections', 'Inspections by the third-party QC agency. Click to see them.'],
  ['failed (not re-tested)', 'Failed tests – related bill items are held until a re-test passes. Click to see them.'],
  ['safety tie', 'Whether a safety hazard is open on this work; QC re-check is needed after it is cleared.'],
  // Bills
  ['bills', 'Part and final bills of this work. Click to see them.'],
  ['paid to agency (net)', 'Net amount paid against the contract value. Click to see the bills paid.'],
  ['checked, not yet billed', 'DGM-checked e-MBook entries that will go into the next bill. Click to see them.'],
  ['bank guarantee', 'Days left on the bank guarantee; an alert goes to the GM 30 days before expiry. Click for details.'],
  // Working estimate / work slip
  ['agreement value', 'Schedule A value at the accepted tender percentage. Click to see the items.'],
  ['work done value', 'Value of DGM-checked e-MBook entries. Click to show the work done estimate.'],
  ['work done', 'Value of work done from the DGM-checked e-MBook. Click to see the items.'],
  ['work to be done', 'Balance work forecast by the Manager. Click to see the items.'],
  ['working estimate', 'Work done + to be done with statutory additions, seigniorage, lump sums and price adjustment. Click to go to the General Abstract.'],
  ['with statutory additions', 'Work done value with statutory additions. Click to show the General Abstract view.'],
  ['excess / (less)', 'Work done against the agreement value. Click to see the items that differ.'],
  // Deviation
  ['excess work', 'Items where work done + to be done is more than the agreement. Click to see them.'],
  ['less work', 'Items where work done + to be done is less than the agreement. Click to see them.'],
  ['net cost impact', 'Net effect of excess and less work on the agreement. Click to see every item.'],
  ['flagged beyond', 'Items that deviate by more than 10%; each needs a justification. Click to see them.'],
  // EOAT
  ['original completion', 'Completion date as per the agreement. Click for details.'],
  ['revised completion', 'Completion date after approved extensions. Click to see the extensions.'],
  ['physical progress', 'Progress from the e-MBook. Click to open the e-MBook.'],
  ['fine levied', 'Fine for contractor-attributable delay. Click to see the requests with fine.'],
  // Price adjustment
  ['materials', 'Price adjustment on the material component. Click to see the entries.'],
  ['labour (g.o.', 'Wage revision under G.O.35 on the labour component. Click to see the entries.'],
  ['price adjustment', 'Total price adjustment payable to or recoverable from the agency. Click to see every entry.'],
];

export const SEC_TEXT = [
  // Executive Dashboard
  ['executive dashboard', 'Welcome banner with the Module I, II and III selector. The chosen module decides the side menu, these cards, the notifications and the header subtitle.'],
  ['reports and registers', 'Opens Reports & Registers: AS / TS register, ageing of approvals, estimate value by head and budget monitoring.'],
  ['contract status by work', 'For each work: working estimate, deviation, EOAT, price adjustment and completion. Click a row to open its working estimate.'],
  ['heads of works', 'One tile per head of works with proposals, value and stage bar. Click a tile, or a colour in its bar, to list those proposals.'],
  ['where proposals stand', 'Number of proposals in each stage group. Click a bar to list them.'],
  ['pending with you', 'Proposals or execution items waiting for your role. Click a row to open it.'],
  ['recent activity', 'Latest actions with date, proposal, action and officer. Click a row to open the proposal.'],
  // New estimate steps
  ['work', 'Name of work, head of works, MCC complaint number and justification of the proposal.'],
  ['jurisdiction & rate basis', 'Circle, division and section, and the SoR year and monthly rates used for the rates.'],
  ['mapped on gis', 'Length, valves and manholes drawn on the map for this proposal.'],
  ['add this stretch to the estimate', 'Choose the pipe and diameter and generate all pipeline items for the length drawn.'],
  ['cost of works by section', 'Value of works in each section. Click a row to see the proposals.'],
  ['add items from sor & master data', 'Search 3,311 SoR entries plus materials, labour, machinery hire, pipes and HMWSSB estimate items by name, code or keyword (best matches first, recent items as chips). Pick an item, tick one or more variants, enter several measurement rows or a formula, and add them in one go. Items not in the SoR are raised as an OD rate request.'],
  ['rate warnings', 'Checks of the rate basis: price date against the SoR year, lines whose rate differs from the master today, notes in the master data and custom rates awaiting approval. "Use master rate" refreshes a rate snapshot.'],
  ['item not in the sor', 'Observed Data request for an item not in the SoR: the rate is worked out from material, transport, handling and contingencies and goes up to the ENC for approval.'],
  ['tables', 'Every table of the master workbook – SoR catalogue by source, materials, labour, zone-wise wages, hire charges, seigniorage, allowances, transportation, pipes and parameters. Filter, page through and export.'],
  ['re-submit', 'The proposal is back with the Manager; after correcting the estimate it is re-submitted from Approvals & Sanctions.'],
  ['detailed estimates in this proposal', 'A proposal can have more than one detailed estimate (for example pipeline and valve chambers). Add or switch here.'],
  ['pipeline quick-add', 'Pipe, diameter, length, road and rock share and depth – generates the full set of pipeline items.'],
  ['add a single item', 'Add one item at a time with No., Length, Breadth and Depth; the quantity is worked out.'],
  ['detailed estimate', 'Measurement lines of this detailed estimate with rate (as priced) and amount. Find lines, edit descriptions, duplicate, or select several lines to delete, duplicate or move them to another detailed estimate. Formula lines show their formula.'],
  ['lead chart', 'Source, lead and charges of each material; the at-site rate is calculated. Click a material to see the working. The DGM signs it with DSC.'],
  ['conveyance slabs used', 'Conveyance charges per km slab (COM-LDLFT-2) used in the lead chart.'],
  ["check against the client's lead chart", 'Compares the calculated at-site rates with the client lead chart.'],
  ['abstract estimate', 'Item-wise quantity, rate and amount from Master Data. Click an item to see the detailed-estimate lines behind it.'],
  ['seigniorage charges', 'Mineral quantities from every item, at G.O.Ms.No.14 rates, with SMET, DMET and 10% LS. Click a mineral to see the items.'],
  ['rates applied', 'Seigniorage rates from the master (G.O.Ms.No.14).'],
  ['mineral factors per unit', 'Mineral quantity per unit of each type of item.'],
  ['general abstract', 'Part I works, Part II reimbursable items with seigniorage, Part III LS provisions and rounding. Click a line to see its working.'],
  ['statutory additions', 'Percentages added to the estimate (GST, labour cess, contingencies …); switch an addition on or off here.'],
  ['proposal checklist', 'Documents and approvals to attach or confirm before submission (Attach buttons).'],
  ['validation before submission', 'Automatic checks of items, quantities, lead chart and documents. All must pass to submit.'],
  ['submit to dgm', 'Remarks and the submit button; the proposal gets its Proposal ID and goes to the DGM.'],
  // Workflow
  ['approval trail', 'All 15 levels with officer, date, action, remarks and DSC. Click a completed level to see every action at that level.'],
  ['action –', 'Current step, the role holding it, fields of that step, remarks and the approve / return / reject buttons.'],
  ['documents generated', 'Abstract, General Abstract, AS proceedings, BOQ, LOA and Schedule A – each opens once its step is done.'],
  ['agreement concluded', 'Agreement details, supplemental agreements and the link to e-MBook & execution.'],
  ['supplemental agreements', 'Record supplemental agreements with number, date, value, reason and signed copy.'],
  // Rate masters
  ['monthly rates', 'Monthly rates of cement, steel and public-health items. Click a material to see the change from the TS month.'],
  ['sor versions', 'SoR years with status, publication and addenda.'],
  ['import sor', 'Upload an Excel file to validate and import as an addendum (pending approval).'],
  ['agency (contractor) master', 'Agencies with class, GST, registration and rating. Click an agency to see its works.'],
  ['conveyance charges', 'Conveyance rates per km slab for trucks and tippers.'],
  ['seigniorage fee', 'Seigniorage fee per cum / MT as per G.O.Ms.No.14.'],
  ['labour rates', 'Daily wages by category as per SoR 2025-26.'],
  ['skilled', 'Daily wages of this labour category.'], ['semi skilled', 'Daily wages of this labour category.'], ['unskilled', 'Daily wages of this labour category.'], ['other category', 'Daily wages of this labour category.'],
  ['machinery rates', 'Hourly hire, fuel and crew charges for 70 machines, with search.'],
  ['centering', 'Centering and scaffolding charges by structural member for the chosen shuttering type.'],
  ['allowances', 'Area, night-time, VVIP and risk allowances on the labour component.'],
  // Requests
  ['new request', 'Raise a new data item, observed data (OD template) or quotation rate request.'],
  ['sealed quotations', 'At least three quotations with vendor, GST no., experience certificate and rate; comparative statement and GM opening confirmation.'],
  ['requests in progress', 'Requests moving through the approval levels. Click a request for its full details.'],
  // Library
  ['documents', 'SoR books, G.O.s and HMWSSB proceedings. Click a row to view, download or print.'],
  ['tender document templates', 'Tender templates by work type and value. Click a row to open it.'],
  // Reports
  ['estimate value by head of works', 'Estimate value per head. Click a bar to see the proposals.'],
  ['pending approvals', 'Proposals pending at each level with days pending (red beyond 7 days). Click a row to open it.'],
  ['budget monitoring', 'Budget, earmarked (FCN), committed, spent and available per head. Click a row to see the works.'],
  ['as / ts register', 'FCN, AS, TS, sanctioned value and LOA / Work Order of each proposal. Click a row to open it.'],
  // GIS
  ['cost analysis of works', 'Works, length, value and cost per metre by section or by docket (MCC). Click a row to see the works.'],
  ['works on the map', 'List of works on the map. Click a work to zoom to it and see its details.'],
  // Exec dashboard
  ['progress by work', 'Progress bar of each work (blue in progress, red hazard open, green completed). Click a bar to open its e-MBook.'],
  ['safety', 'Open hazards, incidents and penalties of each work. Click a row to open Safety & SPT.'],
  ['billing – agency-wise', 'Contract value, paid, balance and bills in approval of each work. Click a row to open Bills & Payments.'],
  ['monthly payment summary', 'Bills paid and net amount by month. Click a month to see its bills.'],
  ['insights', 'Alerts on delay risk, safety, deviations, bank guarantees and pipeline failure risk. Click one to open the related page.'],
  ['deviations', 'Items beyond 10%, excess and less, deviation statement and EOAT of each work, with filters by project, contractor and region. Click a row to open the Deviation Statement.'],
  // e-MBook
  ['request e-mbook', 'The Manager requests the e-MBook; DGM verifies and GM authorises its issue.'],
  ['e-mbook issue', 'Issue checks (AS / TS, items in TS estimate, Schedule A value) and the safety requirements of the work.'],
  ['what the e-mbook is linked to', 'Proposal ID, AS / TS and Schedule A that this e-MBook is tied to.'],
  ['record measurement', 'Record a measurement against a Schedule A or supplemental item with dimensions, chainage, photos and geo-tag.'],
  ['measurement book', 'Every entry with agency acceptance and DGM / GM / CGM checks. Click a tag to see pending entries, or a row for the full entry.'],
  ['steel pre-measurement', 'Bar diameter, number and length for RCC members; the weight is calculated.'],
  ['steel measurements', 'Steel entries recorded. Click the total to see the break-up by bar diameter.'],
  ['right-side page', 'Planned, executed and pending stretches on the map (right-side page of the MB).'],
  ['drawings & calculations', 'Drawings and calculation sheets attached to the e-MBook.'],
  ['abstract of e-mbook', 'Agreement, recorded, checked and balance quantity of each item. Click an item to see its entries.'],
  // Safety
  ['safety forms', 'Forms filed by SPT and the Manager with checks, hazard and routing. Click a form for its details.'],
  ['file a safety form', 'File a construction check, ongoing inspection or completion review.'],
  ['incidents', 'Near misses, accidents and violations reported, with whom they were notified.'],
  ['penalties', 'Penalties from the penalty master; recovered in the next bill.'],
  ['agency dates & sla', 'Start and completion dates of the agency and the SLA; the SLA penalty is proposed here.'],
  ['safety gear & equipment', 'Safety gear placed at site against the IMS issue number, and its return to Stores.'],
  ['safety & qc app', 'Preview of the Safety & QC mobile app used by SPT at site.'],
  // Quality
  ['tests and inspections', 'Every test with type, by whom, result and report. Click a test for its details.'],
  ['record a test', 'Record an in-house test or third-party inspection with result, value and report.'],
  // Materials
  ['gate passes for this work', 'Issued, used, returned and balance of each gate pass with traceability. Click a row for details, or the Used figure for its e-MBook entries.'],
  ['7/f account', 'Material account of the work: received, used, returned and balance; printable.'],
  ['link a gate pass', 'Search the gate passes of the section in IMS and link them to this work.'],
  ['why it matters', 'Why material issued is matched with e-MBook usage.'],
  ['propose recovery', 'Propose recovery from the supplier for sub-standard material.'],
  // Bills
  ['bill', 'The selected bill: items, GST, gross, deductions and net. Click an item to see its e-MBook entries.'],
  ['prepare a bill', 'Generate a part or final bill from DGM-checked entries after the billing checklist passes.'],
  ['billing checklist', 'Safety, QC and completion checks that must pass before a bill.'],
  ['part bill', 'Approval chain of the bill up to payment.'],
  ['final bill', 'Approval chain of the bill up to payment.'],
  ['deductions', 'Income-tax TDS, GST TDS, labour cess and seigniorage, with remittance status.'],
  ['securities', 'Bank guarantee, FSD and EMD of the work.'],
  // Admin
  ['users', 'Users with role and jurisdiction. Click a user to see what is pending with that role.'],
  ['add user', 'Create a user with role and jurisdiction.'],
  ['role permissions', 'Which role can view, create, approve or edit each function.'],
  ['delegate powers', 'Delegate an officer’s powers to another for a period (for example leave).'],
  ['active delegations', 'Delegations now in force.'],
  ['approval time limits', 'Days allowed at each level. Click a level to see the proposals now there.'],
  ['penalty master', 'Safety violations and penalty amounts. Click a violation to see where it was imposed.'],
  ['events and channels', 'Which events go out on in-app, email, SMS and WhatsApp.'],
  ['channels and fallback', 'Switch channels on or off and set the fallback order; send a test message.'],
  ['fallback order', 'Order in which channels are tried if one fails.'],
  // Working estimate
  ['detailed working estimate', 'Agreement, work done, to be done and total of each item with labour / material / machinery. Click an item for its break-up.'],
  ['general abstract – working estimate', 'Works value with statutory additions, seigniorage, lump sums and price adjustment.'],
  ['cost breakup', 'Labour, material and machinery shares. Click one to see it item-wise.'],
  ['checklist', 'Checks that must pass before the estimate can be approved.'],
  ['approval', 'Approval chain with remarks and the action buttons for your level.'],
  // Deviation
  ['item-wise deviation', 'Agreement against done + to be done for each item, with % and justification. Click an item to see its e-MBook entries.'],
  // EOAT
  ['eoat requests', 'Extension requests with days, reason, category, fine and status. Click one to select it.'],
  ['new eoat request', 'Days, reason, category (with / without fine), location-based delay and affected stretch.'],
  ['revised work schedule', 'Milestones with original and revised dates.'],
  ['gis – location-based delay', 'Laid, awaiting check and still-to-lay stretches used to verify a location-based delay. Click a length to see its entries.'],
  ['eoat approval report', 'Printable report with justification, penalty breakdown and approval trail.'],
  // Price adjustment
  ['monthly rate index', 'Index of each material and labour by month (TS month = 100). Click a row to see the entries using it.'],
  ['labour wage revision', 'Whether the G.O.35 wage revision applies to this work.'],
  ['item-wise price adjustment', 'Each entry with component, share, variation and adjustment. Click an entry to see the calculation.'],
  ['price adjustment report', 'Total price adjustment and the revised estimate with adjusted rates.'],
  ['revised estimate with adjusted rates', 'Each item at the agreement rate and the adjusted rate.'],
  // Work slip
  ['work done estimate', 'Abstract, Detailed and General Abstract views of the work done, from checked e-MBook entries.'],
  ['work slip', 'Agreement, deviation statement, executed and excess / less of each item; items beyond 10% need remarks.'],
  ['completion certificate', 'Issued after the work slip is approved; the work is closed.'],
];

// generic texts for the parts that are on every page
export const BAR_TEXT = {
  exec: 'Summary of the selected work. Click the name of work for its approval trail, the contract value for Schedule A, the agency for its works, progress for item-wise progress.',
  estimate: 'Estimate value, Part I, approving authority, tender template and number of lines. Click a value to open the related step.',
  workflow: 'Proposal, estimate value and status. Click the estimate value to see the General Abstract.',
};
export const TABS_TEXT = {
  estimate: 'The eight steps of the estimate. Click a step to open it; Next / Back at the bottom also move between steps.',
  rates: 'Each tab is a master: SoR, monthly rates, versions, agencies, conveyance, seigniorage, labour, machinery hire, centering, allowances and statutory additions.',
  admin: 'Users, roles & permissions, delegation, approval time limits, statutory additions, penalty master and notifications.',
  embook: 'Record measurements, check them, steel, drawings & GIS, and the abstract.',
  other: 'Switch between the views of this page.',
};
export const SELECT_TEXT = {
  exec: 'Choose the work. All execution and contract pages use the same selection.',
  workflow: 'Choose the proposal to view or act on.',
};

export function textFor(list, label) {
  const k = String(label || '').toLowerCase().trim();
  // longest matching key wins (e.g. "work done value" before "work done")
  let best = null;
  list.forEach(([key, t]) => { if (k.startsWith(key) && (!best || key.length > best[0].length)) best = [key, t]; });
  return best ? best[1] : null;
}
