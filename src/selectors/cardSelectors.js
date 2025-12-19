// src/selectors/cardSelectors.js
// Cashflow A model (robust to legacy amount sign conventions)
//
// Conventions:
// - 一般刷卡：transaction.paymentType === "credit" && flowType === "expense" && cardId
// - 信用卡繳款：flowType === "expense" && cardId && (transferType === "cc_payment" || category === "信用卡繳款")
//   ※ 金額正負皆可，計算時一律取 abs()

import { buildCardStatement } from "../utils/statement.js";
import { buildInstallmentEntries, getInstallmentDisplayId } from "./installments.js";
import { calcInstallmentProgress } from "../utils/installmentProgress.js";

const abs = (n) => Math.abs(Number(n || 0));

const isCardPayment = (t) =>
  // cc payment may be stored as flowType="transfer" (new) or legacy "expense"
  ((t?.flowType === "expense" || t?.flowType === "transfer" || t?.type === "transfer") &&
  !!t?.cardId &&
  (t?.transferType === "cc_payment" || t?.category === "信用卡繳款"));

const isCardCharge = (t) =>
  (t?.flowType === "expense") &&
  !!t?.cardId &&
  // 一般刷卡：paymentType=credit（或行動支付綁卡後被正規化為 credit）
  (t?.paymentType === "credit") &&
  !isCardPayment(t);

function parseYearMonth(key) {
  const [y, m] = String(key || "").split("-").map((x) => Number(x));
  if (!y || !m) return null;
  return { year: y, month: m };
}

function calcCardUsedByTx(txs, cardId) {
  const list = Array.isArray(txs) ? txs : [];
  const cardTx = list.filter((t) => String(t?.cardId) === String(cardId));
  const charges = cardTx.filter(isCardCharge).reduce((s, t) => s + abs(t.amount), 0);
  const payments = cardTx.filter(isCardPayment).reduce((s, t) => s + abs(t.amount), 0);
  return Math.max(0, charges - payments);
}

export function selectCardSummary(state, cardId, billingMonthKey) {
  const cards = Array.isArray(state?.cards) ? state.cards : [];
  const transactions = Array.isArray(state?.transactions) ? state.transactions : [];
  const installments = Array.isArray(state?.installments) ? state.installments : [];

  const card = cards.find((c) => String(c.id) === String(cardId));
  if (!card) return null;

  // billingMonthKey: YYYY-MM
  const bmKey = String(billingMonthKey || "");
  const ym = parseYearMonth(bmKey);
  if (!ym) return null;

  // buildCardStatement signature: (card, installments, transactions, year, month, cardsCount)
  const stmt = buildCardStatement(card, installments, transactions, ym.year, ym.month, cards.length);

  // 分期剩餘本金（本期含之後的分期）
  const installmentEntries = buildInstallmentEntries(installments);
  const remainingInstallmentPrincipal = installmentEntries
    .filter(
      (e) =>
        String(e.cardId) === String(card.id) &&
        String(e.billingMonth) >= bmKey
    )
    .reduce((sum, e) => sum + abs(e.amount), 0);

  const creditLimit = abs(card.creditLimit ?? card.limit ?? 0);

  // ⭐ 額度已用 = 一般刷卡未還 + 分期剩餘本金
  const usedByTx = calcCardUsedByTx(transactions, card.id);
  const usedAmount = Math.max(0, usedByTx + remainingInstallmentPrincipal);
  const availableAmount = Math.max(0, creditLimit - usedAmount);

  // 本期刷卡紀錄（非分期）
  const cardEntriesThisBill = Array.isArray(stmt?.creditTx) ? stmt.creditTx : [];

  // 分期進度（用於卡片明細頁顯示）
  const installmentSummaries = (Array.isArray(installments) ? installments : [])
    .filter((inst) => String(inst.cardId) === String(card.id))
    .map((inst) => {
      const iid = getInstallmentDisplayId(inst);
      const { paid, total, percent } = calcInstallmentProgress(installmentEntries, iid, bmKey);
      return {
        ...inst,
        id: iid,
        paid,
        total,
        percent,
      };
    });

  return {
    card,
    statement: stmt,
    cardEntriesThisBill,
    usedAmount,
    creditLimit,
    availableAmount,
    installmentSummaries,
  };
}
