// src/pages/Dashboard.jsx
import { useMemo } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { buildMonthlySummary, toMonthKey } from "../utils/monthlySummary.js";
import { getInstallmentTimeline } from "../utils/installment.js";
import { computeCardLimitStatus } from "../utils/cardLimit.js";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function formatCurrency(amount) {
  const n = Number(amount) || 0;
  return n.toLocaleString("zh-TW");
}

// 建立「某月份」的每日總支出（一般＋分期）
function buildDailyTotals(installments, transactions, monthKey, cards) {
  if (!monthKey) return [];
  const map = new Map();

  // 一般消費：只統計「支出」交易，直接依日期累加
  transactions.forEach((tx) => {
    if (!tx?.date) return;
    if (tx.flowType !== "expense") return;
    const mk = toMonthKey(tx.date);
    if (mk !== monthKey) return;
    const key = tx.date;
    const prev = map.get(key) || 0;
    map.set(key, prev + (Number(tx.amount) || 0));
  });

  // 分期：用 timeline 找到該月應繳，再推一個「預估扣款日」
  const cardMap = new Map();
  cards.forEach((c) => cardMap.set(c.id, c));

  installments.forEach((inst) => {
    const timeline = getInstallmentTimeline(inst);
    timeline.forEach((row) => {
      if (row.month !== monthKey) return;

      const [y, m] = row.month.split("-");
      const card = inst.cardId ? cardMap.get(inst.cardId) : null;
      const dueDay =
        Number(card?.dueDay) ||
        Number(card?.billingDay) ||
        new Date(
          inst.startDate || inst.purchaseDate || `${row.month}-01`
        ).getDate() ||
        1;

      const d = new Date(Number(y), Number(m) - 1, Math.min(28, dueDay));
      const key = d.toISOString().slice(0, 10);
      const prev = map.get(key) || 0;
      map.set(key, prev + (Number(row.amount) || 0));
    });
  });

  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([dateStr, total]) => ({
      date: dateStr,
      label: dateStr.slice(5), // MM-DD
      total,
    }));
}

// 分類總額（單一月份）
function buildCategoryTotals(transactions, monthKey) {
  if (!monthKey) return [];
  const map = new Map();

  transactions.forEach((tx) => {
    if (!tx?.date) return;
    if (tx.flowType !== "expense") return;
    const mk = toMonthKey(tx.date);
    if (mk !== monthKey) return;
    const key = tx.category || "未分類";
    const prev = map.get(key) || 0;
    map.set(key, prev + (Number(tx.amount) || 0));
  });

  return Array.from(map.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

// 圖表 tooltip：柱狀圖
function MonthlyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const value = payload[0].value;
  return (
    <div className="rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
      <div className="mb-0.5 font-medium">{label}</div>
      <div>總支出：{formatCurrency(value)} 元</div>
    </div>
  );
}

// 圖表 tooltip：折線圖
function DailyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const value = payload[0].value;
  return (
    <div className="rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
      <div className="mb-0.5 font-medium">{label}</div>
      <div>單日總支出：{formatCurrency(value)} 元</div>
    </div>
  );
}

export default function DashboardPage() {
  const { state } = useStore();
  const installments = state.installments || [];
  const transactions = state.transactions || [];
  const cards = state.cards || [];

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const thisMonthKey = toMonthKey(todayStr);

  const monthly = useMemo(
    () => buildMonthlySummary(installments, transactions),
    [installments, transactions]
  );

  // 以「今天」所在月份作為「本月」的統計依據，
  // 不再使用「最後一個有資料的月份」，避免被未來分期月份影響。
  const currentMonthKey = thisMonthKey;

  // 本月摘要（若本月沒有任何資料，則給 0）
  const currentBucket =
    monthly.find((m) => m.month === currentMonthKey) || {
      month: currentMonthKey,
      installmentTotal: 0,
      transactionTotal: 0,
      total: 0,
    };

  // 另外保留「最後一個有資料的月份」，給部分異常偵測邏輯使用（目前只在比較時使用）
  const latestDataMonth =
    monthly.length > 0 ? monthly[monthly.length - 1].month : currentMonthKey;

  const monthLabel = currentBucket.month || currentMonthKey || "尚無資料";
  const monthTotal = currentBucket.total || 0;
  const monthInstallmentTotal = currentBucket.installmentTotal || 0;
  const monthTransactionTotal = currentBucket.transactionTotal || 0;

  // 最近 6 個月柱狀圖
  const monthlyChartData = monthly.slice(-6).map((m) => ({
    month: m.month,
    total: m.total,
  }));

  // 本月每日總支出折線圖
  const dailyData = useMemo(
    () => buildDailyTotals(installments, transactions, currentMonthKey, cards),
    [installments, transactions, currentMonthKey, cards]
  );

  // 本月分期應繳（用 timeline）
  const currentMonthInstallments = useMemo(() => {
    if (!currentMonthKey) return [];
    return installments
      .flatMap((inst) =>
        getInstallmentTimeline(inst).map((t, idx) => ({
          ...t,
          inst,
          periodIndex: idx,
        }))
      )
      .filter((entry) => entry.month === currentMonthKey);
  }, [installments, currentMonthKey]);

  const monthInstallmentDue = currentMonthInstallments.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const monthPayableTotal = monthInstallmentDue + monthTransactionTotal;

  // 分期即將到期提醒（取最近 3 筆）
  const upcomingInstallments = useMemo(() => {
    const res = [];
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    ).getTime();

    const cardMap = new Map();
    cards.forEach((c) => cardMap.set(c.id, c));

    installments.forEach((inst) => {
      const timeline = getInstallmentTimeline(inst);
      timeline.forEach((row, idx) => {
        const [y, m] = row.month.split("-");
        const card = inst.cardId ? cardMap.get(inst.cardId) : null;
        const dueDay =
          Number(card?.dueDay) ||
          Number(card?.billingDay) ||
          new Date(
            inst.startDate || inst.purchaseDate || `${row.month}-01`
          ).getDate() ||
          1;

        const d = new Date(Number(y), Number(m) - 1, Math.min(28, dueDay));
        const ts = d.getTime();
        if (ts < todayStart) return; // 已經過去

        res.push({
          inst,
          amount: row.amount,
          paymentDate: d,
          month: row.month,
          periodIndex: idx,
        });
      });
    });

    res.sort((a, b) => a.paymentDate.getTime() - b.paymentDate.getTime());
    return res.slice(0, 3);
  }, [installments, cards, today]);

  const nextUpcoming =
    upcomingInstallments.length > 0 ? upcomingInstallments[0] : null;

  // 信用卡額度概覽
  const cardSummaries = cards.map((card) => {
    const limitStatus = computeCardLimitStatus(card, installments, transactions);
    const limit = Number(limitStatus?.limit) || 0;
    const remaining = Number(limitStatus?.remainingLimit) || 0;
    const ratio = limit ? remaining / limit : 1;
    return { card, limitStatus, ratio };
  });

  // 分類排行榜（Top 5）— 以「本月」為基準
  const categoryRanking = useMemo(
    () => buildCategoryTotals(transactions, currentMonthKey).slice(0, 5),
    [transactions, currentMonthKey]
  );

  // 異常支出偵測
  const alerts = [];

  // 1) 本月 vs 上月總支出
  if (monthly.length >= 2 && currentMonthKey) {
    const idx = monthly.findIndex((m) => m.month === currentMonthKey);
    if (idx > 0) {
      const prev = monthly[idx - 1];
      if (prev.total > 0) {
        const diff = monthTotal - prev.total;
        const diffPct = Math.round((diff / prev.total) * 100);
        if (diffPct >= 20) {
          alerts.push(`本月總支出較上月增加約 ${diffPct}%。`);
        } else if (diffPct <= -20) {
          alerts.push(
            `本月總支出較上月下降約 ${Math.abs(diffPct)}%，值得鼓勵！`
          );
        }
      }
    }
  }

  // 2) 單日爆量（> 2.5 倍平均且 > 1000 元）
  if (dailyData.length > 0 && monthTotal > 0) {
    const avgDaily = monthTotal / dailyData.length;
    dailyData.forEach((d) => {
      if (d.total > avgDaily * 2.5 && d.total > 1000) {
        alerts.push(
          `${d.label} 的單日支出約 ${formatCurrency(
            d.total
          )} 元，明顯高於本月平均單日支出。`
        );
      }
    });
  }

  // 3) 分類異常（本月 > 上月 1.5 倍且增加至少 1,000）
  if (currentMonthKey && monthly.length >= 2) {
    const idx = monthly.findIndex((m) => m.month === currentMonthKey);
    if (idx > 0) {
      const prevMonth = monthly[idx - 1].month;
      const currCats = buildCategoryTotals(transactions, currentMonthKey);
      const prevCats = buildCategoryTotals(transactions, prevMonth);
      const prevMap = new Map(prevCats.map((c) => [c.category, c.total]));

      currCats.forEach((c) => {
        const prevTotal = prevMap.get(c.category) || 0;
        if (!prevTotal) return;
        const diff = c.total - prevTotal;
        const ratio = c.total / prevTotal;
        if (ratio >= 1.5 && diff >= 1000) {
          alerts.push(
            `本月「${c.category}」支出約為上月的 ${ratio.toFixed(
              1
            )} 倍（增加約 ${formatCurrency(diff)} 元）。`
          );
        }
      });
    }
  }

  // 4) 信用卡額度偏低
  cardSummaries.forEach(({ card, limitStatus, ratio }) => {
    if (!limitStatus?.limit) return;
    if (ratio <= 0.1) {
      alerts.push(
        `「${card.name}」可用額度只剩 ${formatCurrency(
          limitStatus.remainingLimit
        )} 元（低於 10%）。`
      );
    } else if (ratio <= 0.2) {
      alerts.push(
        `「${card.name}」可用額度偏低（約 ${Math.round(
          ratio * 100
        )}%），請留意後續刷卡。`
      );
    }
  });

  return (
    <section className="space-y-5 px-4 pb-6 pt-4">
      {/* 標題 */}
      <header className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">
          本月總覽 Dashboard
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          快速掌握本月總支出、每日變化、分類排行榜與分期／額度狀態。
        </p>
      </header>

      {/* 本月總支出 */}
      <div className="rounded-3xl bg-indigo-600 px-5 py-5 text-white shadow-soft">
        <div className="text-xs/5 opacity-80">
          {monthLabel || "本月"} 總支出
        </div>
        <div className="mt-2 text-3xl font-semibold tracking-tight">
          {formatCurrency(monthTotal)} 元
        </div>
        <div className="mt-2 text-[11px] opacity-90">
          分期 {formatCurrency(monthInstallmentTotal)} 元 · 一般消費{" "}
          {formatCurrency(monthTransactionTotal)} 元
        </div>
        <div className="mt-2 text-[11px] opacity-90">
          本月應繳（分期＋一般）約{" "}
          <span className="font-semibold">
            {formatCurrency(monthPayableTotal || monthTotal)} 元
          </span>
          。
        </div>
        {nextUpcoming && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-500/40 px-2 py-1 text-[11px]">
            <span>最近分期繳款日：</span>
            <span className="font-semibold">
              {nextUpcoming.paymentDate.toISOString().slice(0, 10)}
            </span>
            <span>
              （約{" "}
              {Math.max(
                0,
                Math.round(
                  (nextUpcoming.paymentDate.getTime() - today.getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              )}{" "}
              天後）
            </span>
          </div>
        )}
      </div>

      {/* 分期 / 一般消費小卡 */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            本月分期應繳
          </div>
          <div className="mt-2 text-2xl font-semibold text-indigo-600 dark:text-indigo-300">
            {formatCurrency(monthInstallmentDue || monthInstallmentTotal)} 元
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            依各分期的 timeline 推算本月應繳總額。
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            本月一般消費
          </div>
          <div className="mt-2 text-2xl font-semibold text-emerald-600 dark:text-emerald-300">
            {formatCurrency(monthTransactionTotal)} 元
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            含現金、行動支付與非分期的刷卡支出。
          </div>
        </div>
      </div>

      {/* 圖表區：最近 6 個月 + 每日折線圖 */}
      <div className="grid gap-3 lg:grid-cols-2">
        {/* 最近 6 個月總支出 */}
        <div className="min-h-[300px] space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">最近 6 個月總支出</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              單位：元
            </span>
          </div>

          {monthlyChartData.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              尚未有任何支出資料。
            </p>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={200}
              >
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<MonthlyTooltip />} />
                  <Bar
                    dataKey="total"
                    radius={[8, 8, 0, 0]}
                    fill="#4F46E5"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 本月每日支出變化 */}
        <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">本月每日支出變化</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              一般＋分期（估算）
            </span>
          </div>

          {dailyData.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              本月尚未有足夠的每日支出資料。
            </p>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={200}
              >
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<DailyTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 分類排行榜 & 即將到期分期 */}
      <div className="grid gap-3 lg:grid-cols-2">
        {/* 分類排行榜 */}
        <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">本月分類排行榜</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              依金額由高到低
            </span>
          </div>

          {categoryRanking.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              尚未有分類消費資料。
            </p>
          ) : (
            <div className="space-y-2">
              {categoryRanking.map((c) => (
                <div
                  key={c.category}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                >
                  <div>
                    <div className="font-medium">{c.category || "未分類"}</div>
                  </div>
                  <div className="text-right text-sm font-semibold text-slate-700 dark:text-slate-100">
                    {formatCurrency(c.total)} 元
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 即將到期分期 */}
        <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">即將到期的分期</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              只列出最近三筆
            </span>
          </div>

          {upcomingInstallments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              目前沒有即將到期的分期付款。
            </p>
          ) : (
            <div className="space-y-2">
              {upcomingInstallments.map((item, idx) => {
                const d = item.paymentDate;
                const daysLeft = Math.ceil(
                  (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
                );
                const dateLabel = d.toISOString().slice(0, 10);
                return (
                  <div
                    key={item.inst.id + "-" + idx}
                    className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                  >
                    <div>
                      <div className="font-medium">{item.inst.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        預估扣款日 {dateLabel} · 第 {item.periodIndex + 1} 期
                      </div>
                    </div>
                    <div className="text-right text-xs font-semibold">
                      <div>{formatCurrency(item.amount)} 元</div>
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-300">
                        {daysLeft <= 0 ? "今天到期" : `約 ${daysLeft} 天後`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 信用卡額度概覽 */}
      <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold">信用卡額度概覽</h3>
        {cardSummaries.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            尚未建立任何信用卡，可至「卡片」頁新增。
          </p>
        ) : (
          <div className="space-y-3">
            {cardSummaries.map(({ card, limitStatus, ratio }) => {
              const limit = Number(limitStatus?.limit) || 0;
              const remaining = Number(limitStatus?.remainingLimit) || 0;
              const usedInstall =
                Number(limitStatus?.usedByInstallments) || 0;
              const usedSingle =
                Number(limitStatus?.usedBySingleSpending) || 0;

              if (!limit) {
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                  >
                    <div className="text-sm font-medium">{card.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      尚未設定額度，可在「卡片」頁中的「編輯卡片」設定信用額度。
                    </div>
                  </div>
                );
              }

              const usedPercent = Math.min(
                100,
                Math.max(0, (1 - ratio) * 100)
              );

              return (
                <div
                  key={card.id}
                  className="space-y-1 rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">{card.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      額度 {formatCurrency(limit)} 元
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${usedPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>可用 {formatCurrency(remaining)} 元</span>
                    <span>
                      分期 {formatCurrency(usedInstall)} ／ 一般{" "}
                      {formatCurrency(usedSingle)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 提醒卡片 */}
      <div className="space-y-2 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm shadow-sm dark:border-amber-500/60 dark:bg-amber-950/40">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔔</span>
          <h3 className="text-sm font-semibold">本月提醒</h3>
        </div>
        {alerts.length === 0 ? (
          <p className="text-xs text-amber-800/80 dark:text-amber-100/80">
            目前沒有特別需要注意的項目。
          </p>
        ) : (
          <ul className="list-inside list-disc space-y-1 text-xs text-amber-900 dark:text-amber-100">
            {alerts.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
