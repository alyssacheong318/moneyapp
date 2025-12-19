import React, { useMemo, useState } from "react";
import { useBillingMonth } from "../hooks/useBillingMonth.js";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { useNavigate } from "react-router-dom";
import {
  buildInstallmentEntries,
  getInstallmentDisplayId,
} from "../selectors/installments.js";
import { calcInstallmentProgress } from "../utils/installmentProgress.js";
import {
  formatAffectedMonths,
  getAffectedMonths,
} from "../utils/billingEngine.js";

export default function InstallmentsPage() {
  const navigate = useNavigate();
  const { billingMonth } = useBillingMonth();
  const billingKey = billingMonth.toISOString().slice(0, 7);

  const [openId, setOpenId] = useState(null);

  const { state, deleteInstallment } = useStore();
  const installments = Array.isArray(state.installments)
    ? state.installments
    : [];

  const entries = useMemo(
    () => buildInstallmentEntries(installments),
    [installments]
  );

  /** ===============================
   *  ✅ 排序：進行中在前，已結清在後
   *  =============================== */
  const sortedInstallments = useMemo(() => {
    return [...installments].sort((a, b) => {
      const aId = getInstallmentDisplayId(a);
      const bId = getInstallmentDisplayId(b);

      const aProg = calcInstallmentProgress(entries, aId, billingKey);
      const bProg = calcInstallmentProgress(entries, bId, billingKey);

      const aRemaining = Math.max(aProg.total - aProg.paid, 0);
      const bRemaining = Math.max(bProg.total - bProg.paid, 0);

      // 進行中（remaining > 0）排前面，已結清（remaining === 0）排後面
      if (aRemaining === 0 && bRemaining > 0) return 1;
      if (aRemaining > 0 && bRemaining === 0) return -1;

      return 0; // 同狀態維持原順序
    });
  }, [installments, entries, billingKey]);

  const onDelete = (inst) => {
    const id = getInstallmentDisplayId(inst);
    const months = getAffectedMonths(entries, id);
    const msg = months.length
      ? `⚠️ 刪除此分期將影響 ${months.length} 期帳單（${formatAffectedMonths(
          months
        )}）\n此動作無法復原`
      : "⚠️ 刪除此分期將影響多期帳單\n此動作無法復原";
    if (window.confirm(msg)) deleteInstallment(id);
  };

  return (
    <div className="px-4 pb-6 pt-4">
      {/* ===== Header ===== */}
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            分期
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            期數以「帳單月」為準，所有頁面顯示一致。
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/installments/add")}
          className="rounded-xl bg-blue-600 px-3 py-2 text-sm text-white shadow hover:bg-blue-700 active:scale-95"
        >
          新增分期
        </button>
      </header>

      {/* ===== List ===== */}
      <div className="space-y-3">
        {sortedInstallments.map((inst) => {
          const id = getInstallmentDisplayId(inst);
          const { paid, total, percent } = calcInstallmentProgress(
            entries,
            id,
            billingKey
          );

          const remaining = Math.max(total - paid, 0);
          const isCompleted = remaining === 0;

          const detail = entries
            .filter((e) => String(e.installmentId) === String(id))
            .slice()
            .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

          const isOpen = openId === id;

          return (
            <div
              key={id}
              className="
                rounded-2xl border border-slate-200 bg-white p-4 shadow-sm
                dark:border-slate-700 dark:bg-slate-800/60 dark:shadow-none
              "
            >
              {/* ===== Card Header ===== */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {inst.title ?? inst.name ?? "分期"}
                    </div>

                    {/* 已結清標示 */}
                    {isCompleted && (
                      <span
                        className="
                          px-2 py-0.5 text-xs rounded-full
                          bg-emerald-100 text-emerald-700
                          dark:bg-emerald-900/40 dark:text-emerald-300
                        "
                      >
                        已結清 🎉
                      </span>
                    )}
                  </div>

                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    已繳 {paid} / {total} 期
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenId((prev) => (prev === id ? null : id))
                    }
                    className="
                      rounded-xl border px-3 py-1.5 text-xs
                      border-slate-200 text-slate-700 hover:bg-slate-50
                      dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700/50
                    "
                  >
                    {isOpen ? "收合明細" : "查看明細"}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/installments/${id}/edit`)}
                    className="
                      rounded-xl border px-3 py-1.5 text-xs
                      border-slate-200 text-slate-700 hover:bg-slate-50
                      dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700/50
                    "
                  >
                    編輯
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(inst)}
                    className="
                      rounded-xl border px-3 py-1.5 text-xs
                      border-slate-200 text-slate-700 hover:bg-red-50
                      dark:border-slate-600 dark:text-slate-200 dark:hover:bg-red-900/30
                    "
                  >
                    刪除
                  </button>
                </div>
              </div>

              {/* ===== Progress ===== */}
              <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-700">
                <div
                  className={`h-2 rounded-full ${
                    isCompleted
                      ? "bg-emerald-500"
                      : "bg-indigo-500 dark:bg-indigo-400"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              {/* ===== Detail ===== */}
              {isOpen && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                  <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    每期明細
                  </div>
                  <div className="space-y-1">
                    {detail.map((e) => {
                      const paidFlag =
                        String(e.billingMonth) < String(billingKey);
                      return (
                        <div
                          key={e.entryId}
                          className="
                            flex items-center justify-between rounded-lg px-3 py-2 text-sm
                            bg-white dark:bg-slate-800
                          "
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                paidFlag
                                  ? "bg-emerald-500"
                                  : "bg-slate-300 dark:bg-slate-500"
                              }`}
                            />
                            <span className="text-slate-800 dark:text-slate-100">
                              {String(e.billingMonth)}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {paidFlag ? "已繳" : "未繳"}（{e.index}/{e.total}）
                            </span>
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {Number(e.amount || 0).toLocaleString()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* ===== Empty State ===== */}
        {sortedInstallments.length === 0 && (
          <div
            className="
              rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm
              text-slate-500 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-400
            "
          >
            尚無分期，點右上角「新增分期」開始建立。
          </div>
        )}
      </div>
    </div>
  );
}
