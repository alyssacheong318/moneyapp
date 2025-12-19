/**
 * utils/installmentProgress.js
 * v26-prep: Single Source of Truth for installment progress
 *
 * Progress is based on billingMonth ordering (YYYY-MM string compare).
 */
export function calcInstallmentProgress(entries, installmentId, billingMonth) {
  const id = String(installmentId ?? "");
  const bm = String(billingMonth ?? "");
  if (!id || !bm) return { paid: 0, total: 0, percent: 0 };

  const related = (Array.isArray(entries) ? entries : []).filter(
    (e) => String(e.installmentId) === id
  );

  if (related.length === 0) {
    return { paid: 0, total: 0, percent: 0 };
  }

  const total = Number(related[0].total) || 0;
  const paid = related.filter((e) => String(e.billingMonth) < bm).length;
  const percent = total > 0 ? Math.round((paid / total) * 100) : 0;

  return { paid, total, percent };
}
