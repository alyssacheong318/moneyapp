// src/pages/Cards.jsx
import { useStore } from "../hooks/usePersistentStore.jsx";
import { computeCardLimitStatus } from "../utils/cardLimit.js";
import { useNavigate } from "react-router-dom";

function formatCurrency(n) {
  const v = Number(n) || 0;
  return v.toLocaleString("zh-TW");
}

export default function CardsPage() {
  const navigate = useNavigate();
  const { state } = useStore();
  const cards = Array.isArray(state.cards) ? state.cards : [];
  const installments = Array.isArray(state.installments)
    ? state.installments
    : [];
  const transactions = Array.isArray(state.transactions)
    ? state.transactions
    : [];

  return (
    <section className="space-y-5 px-4 pb-6 pt-4">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">信用卡管理</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            管理各家信用卡的額度與使用狀況，點擊卡片可檢視明細或編輯設定。
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/cards/add")}
          className="rounded-2xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-500 active:scale-95"
        >
          新增卡片
        </button>
      </header>

      {cards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-300">
          目前尚未建立任何信用卡，點右上角「新增卡片」來建立你的第一張卡。
        </div>
      ) : (
        <div className="space-y-4">
          {cards.map((card, index) => {
            const status = computeCardLimitStatus(
              card,
              installments,
              transactions
            );
            const limit = Number(status.limit || card.limit || 0);
            const usedInstall = Number(status.usedByInstallments || 0);
            const usedSingle = Number(status.usedBySingleSpending || 0);
            const remaining = Number(status.remainingLimit || 0);
            const usedTotal = usedInstall + usedSingle;
            const usedPercent =
              limit > 0 ? Math.min(100, Math.round((usedTotal / limit) * 100)) : 0;

            const gradientClass =
              index % 3 === 0
                ? "from-indigo-600 via-indigo-500 to-sky-400"
                : index % 3 === 1
                ? "from-emerald-600 via-emerald-500 to-lime-400"
                : "from-slate-800 via-slate-700 to-slate-500";

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => navigate(`/cards/${card.id}`)}
                className="block w-full text-left"
              >
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950/90 text-white shadow-sm ring-1 ring-slate-900/40 dark:border-slate-700 dark:bg-slate-950">
                  {/* 顏色背景 */}
                  <div
                    className={`bg-gradient-to-br ${gradientClass} px-4 pb-4 pt-5 sm:px-5`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2 rounded-full bg-black/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
                          <span>{card.bankName || "Credit Card"}</span>
                        </div>
                        <h3 className="text-base font-semibold tracking-tight">
                          {card.name || "未命名卡片"}
                        </h3>
                        <p className="text-[11px] text-indigo-100/90">
                          帳單日{" "}
                          {card.billingDay
                            ? `${card.billingDay} 日`
                            : "未設定"}{" "}
                          · 繳款日{" "}
                          {card.dueDay ? `${card.dueDay} 日` : "未設定"}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <div className="text-[10px] uppercase tracking-wide text-indigo-100/90">
                          Credit Limit
                        </div>
                        <div className="text-sm font-semibold">
                          {limit ? `${formatCurrency(limit)} 元` : "未設定"}
                        </div>
                      </div>
                    </div>

                    {/* 額度進度條 */}
                    {limit > 0 && (
                      <div className="mt-4 space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-indigo-100/90">
                          <span>已用 {formatCurrency(usedTotal)} 元</span>
                          <span>剩餘 {formatCurrency(remaining)} 元</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-200/40">
                          <div
                            className="h-full rounded-full bg-white/90"
                            style={{ width: `${usedPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 下方細節 */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 px-4 py-3 text-[11px] text-slate-100 sm:px-5">
                    <div className="space-y-0.5">
                      <div className="opacity-70">分期占用</div>
                      <div className="text-xs font-semibold">
                        {formatCurrency(usedInstall)} 元
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="opacity-70">一般刷卡占用</div>
                      <div className="text-xs font-semibold">
                        {formatCurrency(usedSingle)} 元
                      </div>
                    </div>
                    <div className="space-y-0.5 text-right">
                      <div className="opacity-70">可用額度</div>
                      <div className="text-xs font-semibold">
                        {formatCurrency(remaining)} 元
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
