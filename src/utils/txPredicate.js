// Shared transaction predicates (robust to legacy amount sign conventions)

export function isTransfer(tx) {
  const ft = tx?.flowType || tx?.type;
  return ft === "transfer";
}

export function isExpense(tx) {
  const ft = tx?.flowType || tx?.type;
  const amt = Number(tx?.amount) || 0;
  return ft === "expense" && Math.abs(amt) > 0;
}

export function isIncome(tx) {
  const ft = tx?.flowType || tx?.type;
  const amt = Number(tx?.amount) || 0;
  return ft === "income" && Math.abs(amt) > 0;
}

// A-model (cashflow):
// - Category stats count only EXPENSE transactions with a category.
// - Transfers are excluded.
// - Credit-card payments are EXPENSE and are allowed (category is "信用卡繳款").
//   (If you want to exclude them later, filter transferType === "cc_payment".)
export function isExpenseForCategoryStats(tx) {
  if (!isExpense(tx)) return false;
  if (isTransfer(tx)) return false;
  // 信用卡繳款不列入「消費分類」統計（避免把還款當消費）
  if (tx?.transferType === "cc_payment") return false;
  if (String(tx?.category || "").trim() === "信用卡繳款") return false;
  return !!(tx.category && String(tx.category).trim());
}

export function expenseAmountAbs(tx) {
  return Math.abs(Number(tx?.amount) || 0);
}

// Backward-compatible names
export const isRealExpense = isExpense;
