/**
 * selectors/liabilitySelectors.js
 * v26.4 - Credit Card Liability + Net Worth
 *
 * Liability is calculated from current statement remaining per card.
 * Uses utils/statement.buildCardStatement which also includes installment charges due this period.
 */
import { buildCardStatement } from "../utils/statement.js";
// 注意：資產頁的「負債」應代表『本期應繳/剩餘未繳』(statement remaining)，
// 而卡片頁的「已使用額度」是『額度佔用』(一般刷卡＋分期未繳本金)。
// 兩者概念不同，不應混用同一個數字。

export function selectCardLiability(card, installments, transactions, year, month, cardsCount = 1) {
  const stmt = buildCardStatement(card, installments, transactions, year, month, cardsCount);
  if (!stmt) {
    return {
      cardId: card?.id,
      cardName: card?.name,
      total: 0,
      remaining: 0,
      paidTotal: 0,
      dueDate: null,
      overdue: false,
    };
  }
  return {
    cardId: card.id,
    cardName: card.name,
    total: Number(stmt.total) || 0,
    // 注意：資產 / 負債頁面顯示「本期應繳/剩餘」時，
    // 不應把逾期利息混進 remaining（否則會出現 +1/+2 的不一致）。
    // 如需顯示利息，請另外顯示 stmt.interest。
    remaining: Number(stmt.remaining) || 0,
    paidTotal: Number(stmt.paidTotal) || 0,
    dueDate: stmt.dueDate || null,
    overdue: Boolean(stmt.overdue),
  };
}

export function selectLiabilitySummary(state, billingDate) {
  const d = billingDate instanceof Date ? billingDate : new Date();
  const year = d.getFullYear();
  const month = d.getMonth() + 1;

  // 與「卡片頁」一致：以 YYYY-MM 作為本期的單一來源 key
  const billingMonthKey = `${year}-${String(month).padStart(2, "0")}`;

  const cards = Array.isArray(state?.cards) ? state.cards : [];
  const installments = Array.isArray(state?.installments) ? state.installments : [];
  const transactions = Array.isArray(state?.transactions) ? state.transactions : [];

  const perCard = cards.map((c) =>
    selectCardLiability(c, installments, transactions, year, month, cards.length)
  );

  // ✅ 負債總額：以各卡「本期剩餘未繳」合計（與資產頁表格一致）
  const totalLiability = perCard.reduce((sum, x) => sum + (Number(x.remaining) || 0), 0);

  return { year, month, billingMonthKey, perCard, totalLiability };
}
