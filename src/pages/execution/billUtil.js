// Small helpers shared by the Module II billing screens (re-exported number / date formatters).
export { inr, rs, today } from '../../lib/format.js';
export const addYears = (d, n) => { const x = new Date(d); x.setFullYear(x.getFullYear() + n); return x.toISOString().slice(0, 10); };
