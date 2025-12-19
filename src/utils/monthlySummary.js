// src/utils/monthlySummary.js
import { getInstallmentMonthAmount } from "./installment.js";
function addMonthKey(monthKey, n) {
  if (!monthKey) return null;
  const [yStr, mStr] = String(monthKey).split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return null;
  const d = new Date(y, m - 1 + Number(n || 0), 1);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 7);
}

/** 把日期字串轉成 YYYY-MM key */
export function toMonthKey(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/** 加上 n 個月（回傳新的 Date） */
function addMonths(date, n) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + n);
  return d;
}

/**
 * 統計每月的分期金額 + 一般交易（支出 / 收入）
 * installments: 分期清單
 * transactions: 交易清單（含 flowType）
 */
export function computeMonthlySummary(installments, transactions) {
  const map = new Map();

  // 先處理分期：視為「支出」
  installments.forEach((inst) => {
    // v25: 若有 startBillingMonth（YYYY-MM），以它為準；否則退回使用 startDate 的 calendar month
    const startMonth = inst.startBillingMonth || toMonthKey(inst.startDate);
    if (!startMonth) return;

    const months = Number(inst.months) || 0;
    if (!months) return;

    for (let i = 0; i < months; i += 1) {
      const key = inst.startBillingMonth
        ? addMonthKey(startMonth, i)
        : (() => {
            const d = addMonths(new Date(inst.startDate), i);
            return toMonthKey(d.toISOString().slice(0, 10));
          })();
      if (!key) continue;

      if (!map.has(key)) {
        map.set(key, {
          month: key,
          installmentTotal: 0,
          expenseTotal: 0,
          incomeTotal: 0,
          transactions: [], // ⭐ 記錄該月所有交易
        });
      }

      const bucket = map.get(key);
      const amt = getInstallmentMonthAmount(inst, i) || 0;

      bucket.installmentTotal += amt;
      bucket.expenseTotal += amt;
    }
  });

  // 再處理一般交易（收入 / 支出）
  transactions.forEach((tx) => {
    const key = toMonthKey(tx.date);
    if (!key) return;

    if (!map.has(key)) {
      map.set(key, {
        month: key,
        installmentTotal: 0,
        expenseTotal: 0,
        incomeTotal: 0,
        transactions: [],
      });
    }

    const bucket = map.get(key);
    const amtRaw = Number(tx.amount) || 0;
    const amt = Math.abs(amtRaw);

    // 記錄完整 transaction（用來算一般消費）
    bucket.transactions.push(tx);

    if (tx.flowType === "income") {
      bucket.incomeTotal += amt;
    } else {
      bucket.expenseTotal += amt;
    }
  });

  // 整理成陣列 & 計算一般消費（非分期）
  return Array.from(map.values())
    .map((m) => {
      const installment = Number(m.installmentTotal) || 0;
      const expense = Number(m.expenseTotal) || 0;
      const income = Number(m.incomeTotal) || 0;

      // ⭐ 一般消費 = 所有「非分期」支出交易
      const generalExpense = Array.isArray(m.transactions)
        ? m.transactions
            .filter((t) => t.flowType === "expense" && !t.installmentId)
            .reduce((sum, t) => sum + Math.abs(Number(t.amount || 0)), 0)
        : 0;

      return {
        month: m.month,
        installmentTotal: Math.round(installment),
        expenseTotal: Math.round(expense),
        incomeTotal: Math.round(income),

        // ⭐ 一般支出（不含分期）
        transactionTotal: Math.round(generalExpense),

        // total = 全支出（含分期）
        total: Math.round(expense),

        net: Math.round(income - expense),
      };
    })
    .sort((a, b) => (a.month < b.month ? -1 : 1));
}

// 與舊版相容
export const buildMonthlySummary = computeMonthlySummary;
