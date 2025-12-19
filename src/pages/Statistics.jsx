import { useMemo } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { useStore } from "../hooks/usePersistentStore.jsx";
import { formatCurrency } from "../utils/format.js";
import { isExpenseForCategoryStats } from "../utils/txPredicate.js";

function monthKeyFromDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getLastNMonthKeys(n = 6) {
  const now = new Date();
  const keys = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(monthKeyFromDate(d));
  }
  return keys;
}

function txMonthKey(tx) {
  const raw = String(tx?.date || "").trim();
  const m = raw.match(/^(\d{4})[-\/](\d{2})/);
  if (!m) return null;
  return `${m[1]}-${m[2]}`;
}

export default function StatisticsPage() {
  const { state } = useStore();
  const transactions = state?.transactions || [];

  const last6Keys = useMemo(() => getLastNMonthKeys(6), []);
  const currentMonthKey = useMemo(() => monthKeyFromDate(new Date()), []);

  const monthlyExpenseData = useMemo(() => {
    const map = new Map(last6Keys.map((k) => [k, 0]));
    for (const tx of transactions) {
      const mk = txMonthKey(tx);
      if (!mk || !map.has(mk)) continue;
      if (!isExpenseForCategoryStats(tx)) continue;
      map.set(mk, map.get(mk) + Math.abs(Number(tx.amount) || 0));
    }
    return last6Keys.map((k) => ({ month: k, expense: map.get(k) || 0 }));
  }, [transactions, last6Keys]);

  const categoryAgg = useMemo(() => {
    const map = new Map();
    let total = 0;
    for (const tx of transactions) {
      if (txMonthKey(tx) !== currentMonthKey) continue;
      if (!isExpenseForCategoryStats(tx)) continue;
      const amt = Math.abs(Number(tx.amount) || 0);
      if (!amt) continue;
      total += amt;
      const key = String(tx.category || "未分類").trim() || "未分類";
      map.set(key, (map.get(key) || 0) + amt);
    }
    const items = Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    return { total, items };
  }, [transactions, currentMonthKey]);

  const pieData = useMemo(() => categoryAgg.items.slice(0, 6), [categoryAgg]);
  const top5 = useMemo(() => categoryAgg.items.slice(0, 5), [categoryAgg]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">
          統計 Statistics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          只顯示最近 6 個月的「支出」趨勢（排除轉帳、信用卡繳款）。
        </p>
      </header>

      {/* 最近 6 個月支出 */}
      <section className="
        rounded-3xl
        border border-slate-200 dark:border-slate-700
        bg-white dark:bg-slate-800
        p-6 shadow-sm
      ">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            最近 6 個月支出
          </h2>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            單位：元
          </div>
        </div>

        <div className="
          mt-4 h-[320px]
          rounded-xl
          bg-slate-50 dark:bg-slate-900
          p-2
        ">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyExpenseData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#020617",
                  borderColor: "#334155",
                  color: "#e5e7eb"
                }}
                formatter={(v) => formatCurrency(v)}
              />
              <Bar dataKey="expense" fill="#38bdf8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* 分類佔比 */}
        <section className="
          rounded-3xl
          border border-slate-200 dark:border-slate-700
          bg-white dark:bg-slate-800
          p-6 shadow-sm
        ">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            本月分類佔比
          </h2>

          {categoryAgg.total <= 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              尚未有分類資料。
            </p>
          ) : (
            <div className="
              mt-4 h-[280px]
              rounded-xl
              bg-slate-50 dark:bg-slate-900
              p-2
            ">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    formatter={(v) => formatCurrency(v)}
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#334155",
                      color: "#e5e7eb"
                    }}
                  />
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={95}
                    label
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={["#38bdf8", "#60a5fa", "#818cf8", "#a78bfa", "#f472b6", "#fb7185"][i % 6]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* 分類排行榜 */}
        <section className="
          rounded-3xl
          border border-slate-200 dark:border-slate-700
          bg-white dark:bg-slate-800
          p-6 shadow-sm
        ">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            分類排行榜（Top 5）
          </h2>

          {categoryAgg.total <= 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              尚未有分類資料。
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {top5.map((c) => {
                const pct = categoryAgg.total
                  ? Math.round((c.value / categoryAgg.total) * 100)
                  : 0;
                return (
                  <div
                    key={c.name}
                    className="
                      flex items-center justify-between
                      rounded-2xl
                      bg-slate-50 dark:bg-slate-900
                      px-4 py-3
                    "
                  >
                    <div>
                      <div className="font-medium text-slate-800 dark:text-slate-100">
                        {c.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        約 {pct}%
                      </div>
                    </div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      {formatCurrency(c.value)} 元
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
