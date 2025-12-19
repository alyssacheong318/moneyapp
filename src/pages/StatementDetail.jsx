import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { buildInstallmentEntries, getInstallmentDisplayId } from "../selectors/installments.js";
import { calcInstallmentProgress } from "../utils/installmentProgress.js";

function formatCurrency(n) {
  const v = Number(n) || 0;
  return v.toLocaleString("zh-TW");
}

export default function StatementDetailPage() {
  const { cardId, period } = useParams(); // period = YYYY-MM
  const navigate = useNavigate();
  const { state = {} } = useStore();

  const cards = Array.isArray(state.cards) ? state.cards : [];
  const installments = Array.isArray(state.installments) ? state.installments : [];
  const transactions = Array.isArray(state.transactions) ? state.transactions : [];

  const card = cards.find((c) => String(c.id) === String(cardId));

  const monthTx = useMemo(() => {
    return transactions.filter(
      (t) => String(t.cardId) === String(cardId) && String(t.billingMonth ?? t.month ?? "") === String(period)
    );
  }, [transactions, cardId, period]);

  const total = useMemo(() => monthTx.reduce((s, t) => s + (Number(t.amount) || 0), 0), [monthTx]);

  const entries = buildInstallmentEntries(installments);
  const cardInstallments = installments.filter((i) => String(i.cardId) === String(cardId));

  return (
    <div className="px-4 pb-6 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            帳單明細 {period} {card ? `｜${card.name}` : ""}
          </h2>
          <div className="mt-1 text-xs text-slate-500">本期總額：NT$ {formatCurrency(total)}</div>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
        >
          返回
        </button>
      </div>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h3 className="text-sm font-semibold">刷卡紀錄</h3>
        <div className="mt-3 space-y-2">
          {monthTx.map((t) => (
            <div key={t.id ?? t.txId ?? `${t.title}-${t.amount}`} className="flex items-center justify-between text-sm">
              <div className="text-slate-800 dark:text-slate-100">{t.title ?? t.note ?? "消費"}</div>
              <div className="text-slate-500">NT$ {formatCurrency(t.amount)}</div>
            </div>
          ))}
          {monthTx.length === 0 && <div className="text-sm text-slate-400">本期尚無刷卡紀錄</div>}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <h3 className="text-sm font-semibold">分期摘要</h3>
        <div className="mt-3 space-y-2">
          {cardInstallments.map((inst) => {
            const instId = getInstallmentDisplayId(inst);
            const { paid, total: tot } = calcInstallmentProgress(entries, instId, String(period));
            return (
              <div key={instId} className="flex items-center justify-between text-sm">
                <div className="text-slate-800 dark:text-slate-100">{inst.title ?? inst.name ?? "分期"}</div>
                <div className="text-slate-500">已繳 {paid} / {tot} 期</div>
              </div>
            );
          })}
          {cardInstallments.length === 0 && <div className="text-sm text-slate-400">本卡本期無分期摘要</div>}
        </div>
      </section>
    </div>
  );
}
