// src/utils/installment.js

// 計算每期金額（第一期補差額）
export function getInstallmentMonthlyAmount(inst) {
  const total = Number(inst.totalAmount) || 0;
  const m = Number(inst.months) || 0;
  if (!total || !m) return { first: 0, base: 0 };

  const base = Math.floor(total / m);
  const first = total - base * (m - 1);

  return { first, base };
}

/**
 * 回傳指定期數的應繳金額（periodIndex 從 0 起算）
 */
export function getInstallmentMonthAmount(inst, periodIndex) {
  const { first, base } = getInstallmentMonthlyAmount(inst);
  if (periodIndex == null || periodIndex < 0) return 0;
  if (periodIndex === 0) return first;
  return base;
}

// 產生分期 timeline（含：月份 / 金額 / 是否已繳）
export function getInstallmentTimeline(inst) {
  const { first, base } = getInstallmentMonthlyAmount(inst);
  const m = Number(inst.months) || 0;
  if (!m) return [];

  const start = inst.startDate || inst.purchaseDate;
  if (!start) return [];

  const list = [];
  for (let i = 0; i < m; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i);

    list.push({
      month: d.toISOString().slice(0, 7),
      amount: i === 0 ? first : base,
      paid:
        new Date().getTime() >=
        new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
    });
  }

  return list;
}

// Compatibility re-export (used by selectors)
export { calcInstallmentProgress } from "./installmentProgress";
