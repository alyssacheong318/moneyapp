
/**
 * billingEngine.js
 * v25 core installment utilities
 */

export function splitInstallment(data) {
  const { id, totalAmount, installments, startBillingMonth } = data;

  const base = Math.floor(totalAmount / installments);
  const remainder = totalAmount % installments;

  const result = [];
  const [startY, startM] = startBillingMonth.split("-").map(Number);

  for (let i = 0; i < installments; i++) {
    const amount = i === 0 ? base + remainder : base;
    const billingDate = new Date(startY, startM - 1 + i, 1);

    result.push({
      entryId: `${id}-${i + 1}`,
      installmentId: id,
      billingMonth: billingDate.toISOString().slice(0, 7),
      amount,
      index: i + 1,
      total: installments,
    });
  }

  return result;
}

export function getAffectedMonths(entries, installmentId) {
  const months = entries
    .filter(e => e.installmentId === installmentId)
    .map(e => e.billingMonth);

  return [...new Set(months)].sort();
}

/**
 * New: helper used by Installments.jsx
 * Accepts an installment object with entries attached
 */
export function getAffectedMonthsFromInstallment(installment) {
  if (!installment || !installment.entries) return [];

  const months = installment.entries.map(e => e.billingMonth);
  return [...new Set(months)].sort();
}

export function formatAffectedMonths(months) {
  if (!months || months.length === 0) return "";

  if (months.length === 1) {
    return months[0].replace("-", "/");
  }

  const start = months[0].replace("-", "/");
  const end = months[months.length - 1].replace("-", "/");
  return `${start} ～ ${end}`;
}
