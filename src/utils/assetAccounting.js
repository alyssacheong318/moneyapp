/**
 * v26.3 Asset Accounting (Single rule for Assets page)
 * Asset delta means: impact to cash/bank/mobile-wallet balances (NOT credit-card liability).
 *
 * Rules:
 * - Expense paid by credit card => 0 (doesn't change assets immediately)
 * - Expense via mobile wallet sourced from credit card => 0
 * - Otherwise: expense => -abs(amount)
 * - Income to credit card / mobile wallet sourced from credit card => 0 (treat as liability change)
 * - Otherwise: income => +abs(amount)
 */
export function getAssetDelta(tx) {
  if (!tx) return 0;

  const flowType = tx.flowType || tx.type; // legacy fallback
  const paymentType = tx.paymentType || tx.paymentMethod;

  const amount = Number(tx.amount) || 0;
  const abs = Math.abs(amount);

  const mobileSourceKey = tx.mobileSourceKey || "";
  const mobileFromCard = paymentType === "mobile" && String(mobileSourceKey).startsWith("card:");

  const paidByCredit = paymentType === "credit" || mobileFromCard;
  if (paidByCredit) return 0;

  if (flowType === "income") return abs;

  // default treat as expense
  return -abs;
}

export function formatSignedCurrency(delta) {
  const n = Number(delta) || 0;
  const sign = n < 0 ? "-" : "+";
  return { sign, value: Math.abs(n) };
}

// Transfer helpers
export function isTransferTx(tx) {
  return !!(tx && (tx.flowType === "transfer" || tx.category === "transfer" || tx.transferId));
}

// Expense for charts (exclude transfers)
export function isExpenseTxForStats(tx) {
  return !!(tx && (tx.flowType === "expense" || tx.flowType === "spend") && !isTransferTx(tx));
}

