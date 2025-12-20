import React from "react";
import { useBillingMonth } from "../hooks/useBillingMonth";
import { useStore } from "../hooks/usePersistentStore";
import { selectDashboardSummary } from "../selectors/dashboardSelectors";

export default function DashboardPage() {
  const { billingMonth } = useBillingMonth();
  const billingKey = billingMonth.toISOString().slice(0, 7);
  const { state = {} } = useStore();

  const {
    totalExpense,
    topCategories,
    installmentCount,
    remainingPeriods,
    currentMonthInstallmentAmount,
    remainingInstallmentAmount,
  } = selectDashboardSummary(state, billingKey);

  return (
    <div className="p-4 space-y-4">
      {/* 本期總支出 */}
      <section
        className="
          rounded-xl
          bg-white dark:bg-slate-800
          p-4 shadow
          text-slate-800 dark:text-slate-100
        "
      >
        <div className="text-sm text-slate-500 dark:text-slate-400">
          本期總支出
        </div>
        <div className="text-3xl font-bold">
          NT$ {Number(totalExpense || 0).toLocaleString()}
        </div>
      </section>

      {/* 手機直向 / 桌機並列 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 類別 Top 3 */}
        <div
          className="
            rounded-xl
            bg-white dark:bg-slate-800
            p-4 shadow
            text-slate-800 dark:text-slate-100
          "
        >
          <div className="font-medium mb-2">類別 Top 3</div>

          {topCategories.length > 0 ? (
            topCategories.map((c) => (
              <div
                key={c.category}
                className="text-sm flex justify-between py-0.5
                           text-slate-700 dark:text-slate-200"
              >
                <span>{c.category}</span>
                <span>NT$ {c.amount.toLocaleString()}</span>
              </div>
            ))
          ) : (
            <div className="text-sm text-slate-400 dark:text-slate-500">
              本期尚無資料
            </div>
          )}
        </div>

        {/* 分期摘要 */}
        <div
          className="
            rounded-xl
            bg-white dark:bg-slate-800
            p-4 shadow
            text-slate-800 dark:text-slate-100
          "
        >
          <div className="font-medium mb-2">分期摘要</div>

          <div className="text-sm text-slate-700 dark:text-slate-200">
            進行中分期：{installmentCount} 筆
          </div>

          <div className="text-sm text-slate-700 dark:text-slate-200">
            本月分期金額：
            NT$ {Number(currentMonthInstallmentAmount || 0).toLocaleString()}
          </div>

          <div className="text-sm text-slate-700 dark:text-slate-200">
            剩餘期數：{remainingPeriods} 期
          </div>

          <div className="text-sm text-slate-700 dark:text-slate-200">
            剩餘未繳總額：
            NT$ {Number(remainingInstallmentAmount || 0).toLocaleString()}
          </div>
        </div>
      </section>
    </div>
  );
}
