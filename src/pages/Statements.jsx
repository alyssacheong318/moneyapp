
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { buildCardStatement } from "../utils/statement.js";

export default function StatementsPage() {
  const { state } = useStore();
  const cards = Array.isArray(state.cards) ? state.cards : [];
  const installments = Array.isArray(state.installments)
    ? state.installments
    : [];
  const transactions = Array.isArray(state.transactions)
    ? state.transactions
    : [];

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const periodKey = `${year}${String(month).padStart(2, "0")}`;

  const items = useMemo(
    () =>
      cards.map((card) => {
        const statement = buildCardStatement(
          card,
          installments,
          transactions,
          year,
          month
        );

  const hasOverdue = items.some(
    ({ statement }) => statement && statement.overdue && statement.remainingWithInterest > 0
  );
  const hasUnpaid = items.some(
    ({ statement }) => statement && !statement.overdue && statement.remainingWithInterest > 0
  );

        return { card, statement };
      }),
    [cards, installments, transactions, year, month]
  );

  return (
    <section className="space-y-4">
      <header className="pt-2">
        <h2 className="text-lg font-semibold tracking-tight">信用卡帳單</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          依各卡片的「結帳日」自動計算本期帳單期間與應繳金額。
        </p>
      </header>

      {hasOverdue && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] text-rose-700 dark:border-rose-700 dark:bg-rose-900/30 dark:text-rose-200">
          有逾期帳單尚未繳清，請儘快處理以避免利息持續累積。
        </div>
      )}

      {!hasOverdue && hasUnpaid && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-700 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-100">
          本期帳單已產生，部分卡片仍有未繳金額。
        </div>
      )}

      {items.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          尚未建立任何信用卡，請先在「卡片」頁新增。
        </p>
      )}

      <div className="space-y-3">
        {items.map(({ card, statement }) => {
          const href = `/statements/${card.id}/${periodKey}`;
          const periodLabel = statement
            ? statement.periodLabel
            : "尚未設定結帳日";
          const amount = statement ? statement.totalWithInterest ?? statement.total : 0;
          const remaining = statement ? statement.remainingWithInterest ?? statement.remaining ?? 0 : 0;
          const totalLabel = statement ? `${amount.toLocaleString()} 元` : "—";

          let statusText = "尚未設定結帳資訊";
          let statusClass =
            "mt-0.5 inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300";

          if (statement) {
            if (remaining <= 0) {
              statusText = "本期已繳清";
              statusClass =
                "mt-0.5 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200";
            } else if (statement.overdue) {
              statusText = `已逾期，未繳 ${remaining.toLocaleString()} 元`;
              statusClass =
                "mt-0.5 inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] text-rose-700 dark:bg-rose-900/40 dark:text-rose-200";
            } else {
              statusText = `未繳 ${remaining.toLocaleString()} 元`;
              statusClass =
                "mt-0.5 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-700 dark:bg-amber-900/40 dark:text-amber-200";
            }
          }

          return (
            <Link
              key={card.id}
              to={href}
              className="block rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm transition hover:border-primary-500 hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">{card.name}</div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    帳單期間：{periodLabel}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    結帳日 {card.closingDay || "未設定"} · 繳費日{" "}
                    {card.dueDay || "未設定"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    本期應繳
                  </div>
                  <div className="mt-1 text-base font-semibold text-primary-600 dark:text-primary-300">
                    {totalLabel}
                  </div>
                  {statement && (
                    <div className={statusClass}>{statusText}</div>
                  )}
                  {!statement && (
                    <div className="mt-1 text-[10px] text-slate-400">
                      尚未設定結帳資訊
                    </div>
                  )}
                  <div className="mt-1 text-[11px] text-primary-500 dark:text-primary-300">
                    查看明細
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
