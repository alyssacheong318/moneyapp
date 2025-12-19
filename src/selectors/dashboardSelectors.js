// src/selectors/dashboardSelectors.js
import { calcInstallmentProgress } from "../utils/installmentProgress.js";
import { buildInstallmentEntries, getInstallmentDisplayId } from "./installments.js";
import { isExpense, isExpenseForCategoryStats, expenseAmountAbs } from "../utils/txPredicate.js";

const DEFAULT_CUTOFF_DAY = 25;

function billingKeyFromDate(dateStr, cutoffDay = DEFAULT_CUTOFF_DAY) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;

  const y = d.getFullYear();
  const m = d.getMonth(); // 0-based
  const day = d.getDate();
  const cd = Number(cutoffDay) || DEFAULT_CUTOFF_DAY;

  const bm = day > cd ? new Date(y, m + 1, 1) : new Date(y, m, 1);
  return bm.toISOString().slice(0, 7);
}

export function selectDashboardSummary(state, billingMonthKey, cutoffDay = DEFAULT_CUTOFF_DAY) {
  const tx = Array.isArray(state?.transactions) ? state.transactions : [];
  const installments = Array.isArray(state?.installments) ? state.installments : [];

  const key = String(billingMonthKey || "");

  // total expense (支出：以正值加總，顯示更直覺)
  // IMPORTANT: exclude credit-card payments to avoid double counting.
  const totalExpense = tx
    .filter((t) => {
      if (!isExpense(t)) return false;
      // cc payment might be legacy-marked as expense; exclude by transferType/category
      if (t?.transferType === "cc_payment") return false;
      if (String(t?.category || "").trim() === "信用卡繳款") return false;
      const bm = String(t.billingMonth ?? billingKeyFromDate(t.date, cutoffDay) ?? "");
      return bm === key;
    })
    .reduce((sum, t) => sum + expenseAmountAbs(t), 0);

  // category top 3 (支出絕對值)
  const categoryMap = {};
  tx
    .filter((t) => {
      if (!isExpenseForCategoryStats(t)) return false;
      const bm = String(t.billingMonth ?? billingKeyFromDate(t.date, cutoffDay) ?? "");
      return bm === key;
    })
    .forEach((t) => {
      const cat = t.category;
      if (!cat) return;
      categoryMap[cat] = (categoryMap[cat] || 0) + expenseAmountAbs(t);
    });

  const topCategories = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, amount]) => ({ category, amount }));

  // -------------------------
  // installment summary (✅重新修正口徑：以 entries + billingKey 計算)
  // -------------------------
  const installmentEntries = buildInstallmentEntries(installments);

  // helper：找某分期在某 billingKey 的當期金額
  const getMonthAmount = (installmentId) => {
    const e = installmentEntries.find(
      (x) => String(x.installmentId) === String(installmentId) && String(x.billingMonth) === key
    );
    return Number(e?.amount || 0);
  };

  // helper：找某分期在 key(含) 之後的剩餘未繳總額
  const getRemainingAmountFromKey = (installmentId) => {
    return installmentEntries
      .filter(
        (x) =>
          String(x.installmentId) === String(installmentId) &&
          String(x.billingMonth || "") >= key // YYYY-MM 字串可直接比較
      )
      .reduce((sum, x) => sum + Number(x.amount || 0), 0);
  };

  let remainingPeriods = 0;
  let activeInstallmentCount = 0;
  let currentMonthInstallmentAmount = 0;
  let remainingInstallmentAmount = 0;

  installments.forEach((inst) => {
    const id = getInstallmentDisplayId(inst);
    const { paid, total } = calcInstallmentProgress(installmentEntries, id, key);

    const remaining = Math.max(total - paid, 0);
    remainingPeriods += remaining;

    // ✅「進行中」：仍有剩餘期數才算
    if (remaining > 0) {
      activeInstallmentCount += 1;

      // ✅ 本月分期金額：只有在這筆分期涵蓋本 billingKey 才會有值
      currentMonthInstallmentAmount += getMonthAmount(id);

      // ✅ 剩餘未繳總額：從本 billingKey(含) 往後的所有期數金額加總
      remainingInstallmentAmount += getRemainingAmountFromKey(id);
    }
  });

  return {
    totalExpense,
    topCategories,

    // ✅ 這裡維持 Dashboard 原本欄位名稱，但改成「進行中」筆數（避免已結清也算入）
    installmentCount: activeInstallmentCount,

    remainingPeriods,

    // ✅ 方案 B 新增
    currentMonthInstallmentAmount,
    remainingInstallmentAmount,
  };
}
