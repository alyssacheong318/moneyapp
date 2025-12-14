// src/pages/Installments.jsx
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import InstallmentForm from "../components/InstallmentForm.jsx";
import {
  getInstallmentMonthlyAmount,
  getInstallmentTimeline,
} from "../utils/installment.js";

export default function InstallmentsPage() {
  const navigate = useNavigate();
  const { state, deleteInstallment } = useStore();

  const installments = state.installments || [];
  const cards = state.cards || [];

  const [expanded, setExpanded] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const addSectionRef = useRef(null);

  /* ----------------------------- 依卡片分組 ----------------------------- */
  const grouped = {};
  installments.forEach((inst) => {
    const card = cards.find((c) => c.id === inst.cardId);
    const cardName = card ? card.name : "未分類卡片";
    if (!grouped[cardName]) grouped[cardName] = [];
    grouped[cardName].push(inst);
  });

  const handleToggleAdd = () => {
    setShowAdd((prev) => {
      const next = !prev;
      if (!prev && addSectionRef.current) {
        // 展開時自動捲動到新增區塊
        setTimeout(() => {
          addSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 0);
      }
      return next;
    });
  };

  const handleAddSuccess = () => {
    setShowAdd(false);
  };

  /* ----------------------------- 畫面 ----------------------------- */
  return (
    <section className="px-4 py-4 space-y-6">
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">分期列表</h2>
        <button
          type="button"
          onClick={handleToggleAdd}
          className="rounded-2xl border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-95 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          {showAdd ? "隱藏新增" : "新增分期"}
        </button>
      </header>

      {/* 新增分期（可折疊 + 動畫） */}
      <div
        ref={addSectionRef}
        className={`transition-all duration-300 origin-top ${
          showAdd
            ? "max-h-[2000px] opacity-100 scale-y-100 mt-1"
            : "max-h-0 opacity-0 scale-y-95 pointer-events-none"
        }`}
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 space-y-1">
            <h3 className="text-sm font-semibold">新增分期</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              設定金額、期數與日期，系統會自動計算每月應繳金額，並反映在統計與帳單。
            </p>
          </div>
          <InstallmentForm onSuccess={handleAddSuccess} />
        </div>
      </div>

      {/* 若沒有任何分期資料 */}
      {installments.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-300">
          目前尚未建立任何分期，點擊上方「新增分期」即可開始建立第一筆分期。
        </div>
      )}

      {/* 分卡片顯示分期清單（美化卡片風格） */}
      {Object.keys(grouped).map((cardName) => (
        <div key={cardName} className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-200">
            <span className="inline-block h-2 w-2 rounded-full bg-indigo-500" />
            <span>{cardName}</span>
          </div>

          {grouped[cardName].map((inst) => {
            const timeline = getInstallmentTimeline(inst);
            const paidMonths = timeline.filter((t) => t.paid).length;
            const totalMonths = Number(inst.months) || timeline.length || 0;
            const { first, base } = getInstallmentMonthlyAmount(inst);

            const nextItem = timeline.find((t) => !t.paid) || null;
            const nextIndex = nextItem ? timeline.indexOf(nextItem) + 1 : null;
            const progress =
              totalMonths > 0 ? Math.round((paidMonths / totalMonths) * 100) : 0;

            return (
              <div
                key={inst.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 dark:border-slate-700 dark:bg-slate-900 dark:ring-0"
              >
                {/* 卡片上方色帶 */}
                <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-400" />

                <div className="p-4 sm:p-5 space-y-3">
                  {/* Header */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <h4 className="text-base font-semibold leading-tight">
                        {inst.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {totalMonths} 期 · 第 1 期約 {first.toLocaleString()} 元，
                        其餘每期約 {base.toLocaleString()} 元
                      </p>
                      {inst.purchaseDate && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-500">
                          消費日：{inst.purchaseDate}
                          {inst.startDate ? ` · 首期入帳日：${inst.startDate}` : ""}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {nextItem ? (
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-200">
                          下一期 {nextIndex}/{totalMonths} · {nextItem.month}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">
                          已繳清
                        </span>
                      )}

                      <button
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-300"
                        onClick={() =>
                          setExpanded(expanded === inst.id ? null : inst.id)
                        }
                      >
                        {expanded === inst.id ? "收合明細 ▲" : "展開明細 ▼"}
                      </button>

                      <button
                        onClick={() => navigate(`/installments/edit/${inst.id}`)}
                        className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-300"
                      >
                        編輯
                      </button>

                      <button
                        className="text-[11px] font-medium text-red-500 hover:text-red-600"
                        onClick={() => deleteInstallment(inst.id)}
                      >
                        刪除
                      </button>
                    </div>
                  </div>

                  {/* 進度條 */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        已繳 {paidMonths} / {totalMonths} 期
                      </span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* 展開 timeline */}
                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      expanded === inst.id ? "max-h-[600px] mt-3" : "max-h-0"
                    }`}
                  >
                    <div className="space-y-1 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
                      {timeline.map((item) => (
                        <div
                          key={`${inst.id}-${item.month}`}
                          className="flex items-center justify-between rounded-xl px-2 py-1"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.paid
                                  ? "bg-emerald-500"
                                  : "bg-slate-300 dark:bg-slate-500"
                              }`}
                            />
                            <span>
                              {item.month}（{item.paid ? "已繳" : "未繳"}）
                            </span>
                          </span>
                          <span className="font-medium">
                            {item.amount.toLocaleString()} 元
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}
