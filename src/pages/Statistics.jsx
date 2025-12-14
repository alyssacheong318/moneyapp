// src/pages/Statistics.jsx
import { useMemo } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { buildMonthlySummary, toMonthKey } from "../utils/monthlySummary.js";
import { getInstallmentTimeline } from "../utils/installment.js";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function formatCurrency(n) {
  return (Number(n) || 0).toLocaleString("zh-TW");
}

export default function StatisticsPage() {
  const { state } = useStore();
  const transactions = state.transactions || [];
  const installments = state.installments || [];

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const thisMonthKey = toMonthKey(todayStr);

  // --- 每月摘要 ---
  const monthly = useMemo(
    () => buildMonthlySummary(installments, transactions),
    [installments, transactions]
  );

  // 以「今天」所在月份作為「本月」統計依據
  const currentMonthKey = thisMonthKey;

  const currentBucket =
    monthly.find((m) => m.month === currentMonthKey) || {
      month: currentMonthKey,
      installmentTotal: 0,
      transactionTotal: 0,
      total: 0,
    };

  const monthTotal = currentBucket.total || 0;

  // 最近 6 個月：分期 vs 一般
  const barsData = monthly.slice(-6).map((m) => ({
    month: m.month,
    transactionTotal: m.transactionTotal || 0,
    installmentTotal: m.installmentTotal || 0,
  }));

  // 本月分類總額（for Pie + 排行榜）
  const categoryTotals = useMemo(() => {
    const map = new Map();
    transactions.forEach((tx) => {
      if (!tx?.date) return;
      if (tx.flowType !== "expense") return;
      if (toMonthKey(tx.date) !== currentMonthKey) return;

      const key = tx.category || "未分類";
      const prev = map.get(key) || 0;
      map.set(key, prev + (Number(tx.amount) || 0));
    });

    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions, currentMonthKey]);

  const pieData = categoryTotals.map((c) => ({
    name: c.name,
    value: c.value,
  }));

  const PIE_COLORS = ["#4F46E5", "#06B6D4", "#22C55E", "#F59E0B", "#EC4899"];

  return (
    <section className="space-y-5 px-4 pb-6 pt-4">
      <header>
        <h2 className="text-lg font-semibold tracking-tight">
          統計 Statistics
        </h2>
        <p className="text-sm text-slate-500">
          查看支出趨勢、分類占比等統計資料。
        </p>
      </header>

      {/* --- 最近 6 個月分期 vs 一般 --- */}
      <div className="min-h-[300px] space-y-2 rounded-3xl border bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">最近 6 個月分期 vs 一般支出</h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            單位：元
          </span>
        </div>

        {barsData.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            尚未有資料。
          </p>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              minHeight={200}
            >
              <BarChart data={barsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="transactionTotal" stackId="a" fill="#4F46E5" />
                <Bar dataKey="installmentTotal" stackId="a" fill="#22C55E" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* --- Pie Chart + 排行 --- */}
      <div className="grid gap-3 lg:grid-cols-2">
        {/* Pie Chart */}
        <div className="space-y-2 rounded-3xl border bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">本月分類占比</h3>

          {pieData.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              尚未有分類資料。
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={240}
              >
                <PieChart>
                  <Pie
                    data={pieData}
                    nameKey="name"
                    dataKey="value"
                    innerRadius="55%"
                    outerRadius="80%"
                    paddingAngle={2}
                  >
                    {pieData.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 排行榜 */}
        <div className="space-y-2 rounded-3xl border bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-semibold">分類排行榜（Top 5）</h3>

          {categoryTotals.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              尚未有資料。
            </p>
          ) : (
            <div className="space-y-2">
              {categoryTotals.slice(0, 5).map((c) => {
                const pct =
                  monthTotal > 0
                    ? Math.round((c.value / monthTotal) * 100)
                    : 0;

                return (
                  <div
                    key={c.name}
                    className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                  >
                    <div>{c.name}</div>
                    <div className="text-right">
                      <div className="font-semibold">
                        {formatCurrency(c.value)} 元
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        約 {pct}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
