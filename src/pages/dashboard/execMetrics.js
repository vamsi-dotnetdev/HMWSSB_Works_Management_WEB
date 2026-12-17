import { worksInExecution, progressOf } from '../../components/ExecCommon.jsx';
import { billCalc, CHAINS, deviationRows, execPending } from '../../lib/execution.js';

// Store updates clone proposals before editing. Module selection preserves their identity.
function cached(calculate) {
  const results = new WeakMap();
  return (key) => {
    if (!results.has(key)) results.set(key, calculate(key));
    return results.get(key);
  };
}

export const dashboardWorks = cached((proposals) => {
  const works = worksInExecution({ proposals });
  return { works, ex: works.filter((proposal) => proposal.exec) };
});

export const workBills = cached((proposal) => proposal.exec.bills.map((bill) => ({
  p: proposal, b: bill, c: billCalc(proposal, bill.ids, bill.final),
})));

export const paidBills = cached((proposals) => dashboardWorks(proposals).ex
  .flatMap(workBills).filter(({ b }) => b.step >= CHAINS.bill.length));

export const workProgress = cached(progressOf);
export const workDeviations = cached(deviationRows);

const pendingByRole = cached(() => new Map());
export function dashboardPending(proposals, role) {
  const pending = pendingByRole(proposals);
  if (!pending.has(role)) pending.set(role, execPending(proposals, role));
  return pending.get(role);
}
