import { formatDate } from "./date";
import { getInstallmentMonthAmount } from "./installment.js";

/**
 * 取得某張卡在指定年份與月份的帳單起訖區間
 * year: 2025, month: 1, closingDay: 15
 */
export function getStatementBounds(year, month, closingDay) {
  const cd = Number(closingDay);
  if (!cd || Number.isNaN(cd) || cd < 1 || cd > 31) {
    return null;
  }

  // 結帳日：以「帳單月」(billing month) 對應到「次月結帳日」
  // 例：帳單月 2025-11，若結帳日 12 日，則區間為 2025/11/13 ～ 2025/12/12
  const end = new Date(year, month, cd);
  if (Number.isNaN(end.getTime())) return null;

  // 上一個結帳日
  const prevClosing = new Date(year, month - 1, cd);
  if (Number.isNaN(prevClosing.getTime())) return null;

  const start = new Date(prevClosing.getFullYear(), prevClosing.getMonth(), cd + 1);

  return { start, end };
}

function isDateInRange(dateStrOrDate, start, end) {
  if (!dateStrOrDate) return false;
  const d =
    dateStrOrDate instanceof Date ? dateStrOrDate : new Date(dateStrOrDate);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() >= start.getTime() && d.getTime() <= end.getTime();
}



export function buildCardStatement(
  card,
  installments,
  transactions,
  year,
  month,
  cardsCount = 1
) {
  if (!card) return null;
  const bounds = getStatementBounds(year, month, card.closingDay || card.billingDay);
  if (!bounds) return null;
  const { start, end } = bounds;

  const allTx = Array.isArray(transactions) ? transactions : [];
  const allInst = Array.isArray(installments) ? installments : [];

  // 本期信用卡一般刷卡（非分期）
  const creditTx = allTx.filter((tx) => {
    const txType = tx.paymentType ?? tx.type;
    if (txType !== "credit") return false;
    if (tx.cardId !== card.id) return false;
    if (!tx.date) return false;
    return isDateInRange(tx.date, start, end);
  });

  // 分期應繳：從所有綁定此卡的分期資料中，找出「應在此區間繳款」的期數
  const installmentCharges = [];
  allInst
    .filter((inst) => inst.cardId === card.id)
    .forEach((inst) => {
      const months = Number(inst.months) || 0;
      if (!months) return;
      const startDateStr = inst.startDate || inst.purchaseDate;
      if (!startDateStr) return;
      const baseDate = new Date(startDateStr);
      if (Number.isNaN(baseDate.getTime())) return;

      for (let i = 0; i < months; i++) {
        const due = new Date(baseDate);
        due.setMonth(due.getMonth() + i);
        const dueDateStr = due.toISOString().slice(0, 10);
        if (isDateInRange(due, start, end)) {
          const monthPay = getInstallmentMonthAmount(inst, i);
          if (!monthPay) break;
          installmentCharges.push({
            ...inst,
            periodIndex: i + 1,
            monthPay,
            dueDate: dueDateStr,
          });
          break; // 一個月份只會被算一次
        }
      }
    });

  // 注意：交易資料通常以「支出為負數」記錄。
  // 在帳單/負債/額度計算中，我們需要用「絕對值」代表實際刷卡金額。
  const creditTotal = creditTx.reduce((sum, tx) => {
    const amt = Number(tx.amount) || 0;
    return sum + Math.abs(amt);
  }, 0);
  const installmentTotal = installmentCharges.reduce(
    (sum, inst) => sum + (Number(inst.monthPay) || 0),
    0
  );
  const total = creditTotal + installmentTotal;

  // 計算繳費截止日（若卡片有設定 dueDay）
  let dueDateObj = null;
  const dueDayNum = Number(card.dueDay);
  if (!Number.isNaN(dueDayNum) && dueDayNum >= 1 && dueDayNum <= 31) {
    // 簡化：以「帳單結束當月」的繳費日為 due date
    dueDateObj = new Date(end.getFullYear(), end.getMonth(), dueDayNum);
    if (Number.isNaN(dueDateObj.getTime())) {
      dueDateObj = null;
    }
  }

  // 找出本期內的信用卡繳款紀錄（非信用卡本身，且分類 / 標題 / 備註包含「信用卡繳款」）
  const today = new Date();

  const paymentTx = allTx.filter((tx) => {
    const txType = tx.paymentType ?? tx.type;
    if (txType === "credit") return false;
    if (tx.cardId !== card.id) return false;
    if (!tx.date) return false;

    const text = `${tx.title || ""} ${tx.category || ""} ${tx.note || ""}`;
    if (!text.includes("信用卡繳款")) return false;

    // 繳款日視為在本期內到「今天」為止
    return isDateInRange(tx.date, start, today);
  });

  // 繳款同樣多半記為負數（支出），這裡以絕對值表示「實際已繳金額」
  const paidTotal = paymentTx.reduce((sum, tx) => {
    const amt = Number(tx.amount) || 0;
    return sum + Math.abs(amt);
  }, 0);

  let remaining = total - paidTotal;
  if (remaining < 0) remaining = 0;

  // 利息與逾期判斷
  let overdue = false;
  let interest = 0;
  let daysOverdue = 0;

  if (dueDateObj && remaining > 0) {
    const dueMidnight = new Date(
      dueDateObj.getFullYear(),
      dueDateObj.getMonth(),
      dueDateObj.getDate()
    ).getTime();
    const todayMidnight = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    ).getTime();

    if (todayMidnight > dueMidnight) {
      overdue = true;
      const diffMs = todayMidnight - dueMidnight;
      daysOverdue = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      // 依你設定：需要計算利息
      const DAILY_RATE = 0.00045; // 約年利率 16% 左右，可再調整
      interest = Math.floor(remaining * DAILY_RATE * daysOverdue);
    }
  }

  const totalWithInterest = total + interest;
  const remainingWithInterest = remaining + interest;

  const periodLabel = `${formatDate(start)} ～ ${formatDate(end)}`;
  const dueDate =
    dueDateObj && !Number.isNaN(dueDateObj.getTime())
      ? dueDateObj.toISOString().slice(0, 10)
      : null;

  return {
    start,
    end,
    periodLabel,
    creditTx,
    installmentCharges,
    creditTotal,
    installmentTotal,
    total,
    // v16: 繳款 & 利息狀態
    dueDate,
    paidTotal,
    remaining,
    interest,
    overdue,
    daysOverdue,
    totalWithInterest,
    remainingWithInterest,
    // Backward-compatible summary used by UI
    summary: {
      due: totalWithInterest,
      paid: paidTotal,
      remaining: remainingWithInterest,
      dueDate,
      interest,
      overdue,
      daysOverdue,
    },
  };
}
