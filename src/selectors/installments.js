/**
 * selectors/installments.js
 * v26-prep: keep domain logic out of UI
 */
import { splitInstallment } from "../utils/billingEngine.js";

export function buildInstallmentEntries(installments = []) {
  const list = Array.isArray(installments) ? installments : [];
  const entries = [];
  for (const inst of list) {
    // Normalize expected fields
    const id = inst.id ?? inst.installmentId ?? inst.installment_id;
    const totalAmount = Math.round(Number(inst.totalAmount ?? inst.amount ?? 0) || 0);
    const months = Math.max(1, parseInt(inst.months ?? inst.installments ?? 1, 10) || 1);
    const startBillingMonth = inst.startBillingMonth ?? inst.startMonth ?? inst.startBilling ?? null;

    if (!id || !startBillingMonth) continue;

    const parts = splitInstallment({
      id: String(id),
      totalAmount,
      installments: months,
      startBillingMonth: String(startBillingMonth),
    });

    // carry metadata for UI
    for (const p of parts) {
      entries.push({
        ...p,
        cardId: inst.cardId,
        title: inst.title ?? inst.name ?? "分期",
        category: inst.category,
      });
    }
  }
  return entries;
}

export function getInstallmentDisplayId(inst) {
  return String(inst.installmentId ?? inst.id ?? inst.installment_id ?? "");
}
