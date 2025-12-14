
import { useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { buildCardStatement } from "../utils/statement.js";

export default function StatementDetailPage() {
  const { cardId, period } = useParams();
  const navigate = useNavigate();
  const { state, addTransaction } = useStore();

  const cards = Array.isArray(state.cards) ? state.cards : [];
  const installments = Array.isArray(state.installments)
    ? state.installments
    : [];
  const transactions = Array.isArray(state.transactions)
    ? state.transactions
    : [];

  const card = cards.find((c) => c.id === cardId);

  const { year, month } = useMemo(() => {
    if (!period || period.length !== 6) {
      const today = new Date();
      return {
        year: today.getFullYear(),
        month: today.getMonth() + 1,
      };
    }
    const y = Number(period.slice(0, 4));
    const m = Number(period.slice(4));
    if (!y || !m) {
      const today = new Date();
      return {
        year: today.getFullYear(),
        month: today.getMonth() + 1,
      };
    }
    return { year: y, month: m };
  }, [period]);

  const statement = useMemo(() => {
    if (!card) return null;
    return buildCardStatement(card, installments, transactions, year, month);
  }, [card, installments, transactions, year, month]);

  if (!card) {
    return (
      <section className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-xs text-slate-500 underline"
        >
          返回
        </button>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          找不到對應的信用卡。
        </p>
      </section>
    );
  }

  if (!statement) {
    return (
      <section className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-xs text-slate-500 underline"
        >
          返回
        </button>
        <h2 className="text-lg font-semibold">{card.name} 帳單</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          尚未設定結帳日，或資料不足以計算本期帳單。請先在「卡片」頁設定結帳日，或新增分期 / 刷卡紀錄後再試。
        </p>
      </section>
    );
  }

  const {
    periodLabel,
    creditTx,
    installmentCharges,
    creditTotal,
    installmentTotal,
    total,
    dueDate,
    paidTotal,
    remaining,
    interest,
    overdue,
    daysOverdue,
    totalWithInterest,
    remainingWithInterest,
  } = statement;

  const handleAutoPay = () => {
    const amount = remainingWithInterest ?? remaining ?? 0;
    if (!amount || amount <= 0) {
      window.alert("本期帳單已繳清，無需扣款。");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const title = `信用卡繳款 - ${card.name}`;
    const note = `自動繳清 ${periodLabel} 帳單（含利息 ${interest?.toLocaleString?.() || interest || 0} 元）`;

    addTransaction({
      title,
      amount,
      paymentType: "cash",
      cardId: card.id,
      date: today,
      category: "信用卡繳款",
      note,
    });
  };

  return (
    <section className="space-y-4">
      <header className="space-y-1 pt-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-xs text-slate-500 underline"
        >
          返回
        </button>
        <h2 className="text-lg font-semibold tracking-tight">
          {card.name} 帳單明細
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          帳單期間：{periodLabel}（依卡片結帳日計算）
        </p>
      </header>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              本期應繳總額（含利息）
            </div>
            <div className="mt-1 text-2xl font-semibold text-primary-600 dark:text-primary-300">
              {(totalWithInterest ?? total).toLocaleString()} 元
            </div>
            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              其中：單筆刷卡 {creditTotal.toLocaleString()} 元 · 分期應繳{" "}
              {installmentTotal.toLocaleString()} 元
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              已繳 {paidTotal.toLocaleString()} 元 · 尚未繳{" "}
              {(remainingWithInterest ?? remaining ?? 0).toLocaleString()} 元
            </div>
            {interest > 0 && (
              <div className="mt-1 text-[11px] text-rose-500 dark:text-rose-300">
                因逾期 {daysOverdue} 天，已產生利息 {interest.toLocaleString()} 元。
              </div>
            )}
            <div className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
              本頁僅為試算，實際帳單金額請以銀行帳單為準。
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 text-right text-[11px]">
            <div className="text-slate-500 dark:text-slate-400">
              繳費截止日：{dueDate || "未設定"}
            </div>
            <div
              className={`inline-flex items-center rounded-full px-2 py-0.5 ${
                (remainingWithInterest ?? remaining ?? 0) <= 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
                  : overdue
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-100"
              }`}
            >
              {(remainingWithInterest ?? remaining ?? 0) <= 0
                ? "本期已繳清"
                : overdue
                ? "本期已逾期"
                : "本期尚未繳清"}
            </div>
            <button
              type="button"
              onClick={handleAutoPay}
              className="mt-1 rounded-2xl bg-primary-600 px-3 py-1 text-[11px] font-medium text-white shadow-sm hover:bg-primary-500 active:scale-95"
            >
              一鍵繳清本期帳單
            </button>
          </div>
        </div>
      </div>

      {/* 刷卡列表 */}
      <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold">刷卡消費</h3>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {creditTx.length} 筆 · 共 {creditTotal.toLocaleString()} 元
          </div>
        </div>
        {creditTx.length === 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            本期沒有刷卡消費。
          </p>
        )}
        {creditTx.length > 0 && (
          <div className="space-y-2">
            {creditTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/60"
              >
                <div>
                  <div className="text-sm font-medium">{tx.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tx.date} · {tx.category || "未分類"}
                  </div>
                </div>
                <div className="text-right text-sm font-semibold">
                  {Number(tx.amount || 0).toLocaleString()} 元
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 分期列表 */}
      <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold">分期應繳</h3>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {installmentCharges.length} 筆 · 共{" "}
            {installmentTotal.toLocaleString()} 元
          </div>
        </div>
        {installmentCharges.length === 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            本期沒有需要繳款的分期。
          </p>
        )}
        {installmentCharges.length > 0 && (
          <div className="space-y-2">
            {installmentCharges.map((inst) => (
              <div
                key={inst.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/60"
              >
                <div>
                  <div className="text-sm font-medium">{inst.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    第 {inst.periodIndex} 期 · 應繳日 {inst.dueDate}
                  </div>
                </div>
                <div className="text-right text-sm font-semibold">
                  {Number(inst.monthPay || 0).toLocaleString()} 元
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2">
        <Link
          to="/statements"
          className="text-xs text-primary-600 underline dark:text-primary-300"
        >
          返回帳單總覽
        </Link>
      </div>
    </section>
  );
}
