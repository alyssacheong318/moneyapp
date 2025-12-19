// src/utils/cardLimit.js
import { getInstallmentTimeline } from "./installment.js";

/**
 * 計算分期尚未繳的金額（未來攤提）
 */
export function computeInstallmentUsed(inst, now = new Date()) {
  const timeline = getInstallmentTimeline(inst);
  return timeline
    .filter((t) => !t.paid)
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * 計算一般刷卡的占用（非分期）
 */
export function computeSingleSpendingUsed(cardId, transactions = []) {
  return transactions
    .filter((tx) => tx.cardId === cardId && !tx.installmentId && tx.flowType === "expense")
    .reduce((sum, tx) => sum + Math.abs(Number(tx.amount || 0)), 0);
}

/**
 * 統整信用卡額度狀態
 */
export function computeCardLimitStatus(card, installments = [], transactions = []) {
  const limit = Number((card.creditLimit ?? card.limit) || 0);

  // 分期尚未攤提的金額占用
  const usedByInstallments = installments
    .filter((i) => i.cardId === card.id)
    .reduce((sum, inst) => sum + computeInstallmentUsed(inst), 0);

  // 非分期刷卡占用
  const usedBySingleSpending = computeSingleSpendingUsed(card.id, transactions);

  const totalUsed = usedByInstallments + usedBySingleSpending;
  const remainingLimit = limit - totalUsed;

  return {
    limit,
    usedByInstallments,
    usedBySingleSpending,
    remainingLimit: Math.max(0, remainingLimit),
  };
}
