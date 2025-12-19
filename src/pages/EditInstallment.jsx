// src/pages/EditInstallment.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import {
  getAffectedMonthsFromInstallment,
  formatAffectedMonths,
} from "../utils/billingEngine.js";

export default function EditInstallmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateInstallment } = useStore();
  const { installments, cards } = state;

  const target = (installments || []).find((i) => i.id === id) || null;

  /** 表單狀態 */
  const [title, setTitle] = useState("");
  const [cardId, setCardId] = useState("");
  const [category, setCategory] = useState("其他");
  const [totalAmount, setTotalAmount] = useState("");
  const [months, setMonths] = useState(1);
  const [purchaseDate, setPurchaseDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    if (!target) return;
    setTitle(target.title || "");
    setCardId(target.cardId || "");
    setCategory(target.category || "其他");
    setTotalAmount(String(target.totalAmount ?? ""));
    setMonths(Number(target.months) || 1);
    setPurchaseDate(target.purchaseDate || "");
    setStartDate(target.startDate || "");
    setEndDate(target.endDate || "");
  }, [target?.id]);

  /** 👉 正確分期金額（首期補差額，其餘每期固定） */
  const firstMonthlyAmount = useMemo(() => {
    const amt = Number(totalAmount) || 0;
    const m = Number(months) || 1;
    if (!amt || !m) return 0;
    const base = Math.floor((amt / m) * 100) / 100;
    const first = amt - base * (m - 1);
    return Math.floor(first * 100) / 100;
  }, [totalAmount, months]);

  const baseMonthlyAmount = useMemo(() => {
    const amt = Number(totalAmount) || 0;
    const m = Number(months) || 1;
    if (!amt || !m) return 0;
    const raw = amt / m;
    return Math.floor(raw * 100) / 100;
  }, [totalAmount, months]);

  const affectedMonths = useMemo(() => {
    if (!target) return [];
    const draft = {
      ...target,
      title,
      cardId,
      category,
      totalAmount: Number(totalAmount) || target.totalAmount,
      months: Number(months) || 1,
      purchaseDate: purchaseDate || null,
      startDate: startDate || null,
      endDate: endDate || null,
    };
    return getAffectedMonthsFromInstallment(draft);
  }, [target, title, cardId, category, totalAmount, months, purchaseDate, startDate, endDate]);

  if (!target) {
    return (
      <section className="px-4 pt-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          找不到分期資料（可能已被刪除）
        </p>
      </section>
    );
  }

  /** 提交修改（Phase 3：修改 = 整組重算，並提示影響範圍） */
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const card = (cards || []).find((c) => c.id === cardId) || null;

    const payload = {
      ...target,
      title: title.trim(),
      cardId,
      cardName: card?.name || target.cardName || "",
      category,

      purchaseDate: purchaseDate || null,
      startDate: startDate || null,
      endDate: endDate || null,

      months: Number(months) || 1,
      totalAmount: Number(totalAmount) || target.totalAmount,

      // 保留既有欄位（相容舊版顯示）
      firstMonthlyAmount,
      baseMonthlyAmount,
    };

    const monthsList = getAffectedMonthsFromInstallment(payload);
    const range = formatAffectedMonths(monthsList);
    const msg = `即將更新此分期，影響 ${monthsList.length} 期帳單（${range || "—"}）。\n\n確定儲存變更嗎？`;
    if (!window.confirm(msg)) return;

    updateInstallment(id, payload);
    navigate("/installments");
  };

  return (
    <section className="space-y-4 px-4 sm:px-6 lg:px-8">
      <header className="space-y-1 pt-2">
        <h2 className="text-lg font-semibold">編輯分期</h2>
        <p className="text-sm text-slate-500">
          可調整金額、期數、日期；每期金額會自動重新計算。
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        {/* 名稱 */}
        <div>
          <label className="font-semibold">名稱</label>
          <input
            type="text"
            className="w-full rounded-2xl border px-4 py-3 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* 卡片 */}
        <div>
          <label className="font-semibold">信用卡</label>
          <select
            className="w-full rounded-2xl border px-3 py-2 text-sm"
            value={cardId}
            onChange={(e) => setCardId(e.target.value)}
          >
            <option value="">保留原卡片</option>
            {(cards || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* 金額 / 期數 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="font-semibold">總金額</label>
            <input
              type="number"
              className="w-full rounded-2xl border px-3 py-2"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
            />
          </div>

          <div>
            <label className="font-semibold">期數</label>
            <input
              type="number"
              min="1"
              className="w-full rounded-2xl border px-3 py-2"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            />
            <p className="text-xs text-slate-500 mt-1">
              第 1 期：{firstMonthlyAmount.toLocaleString()} 元， 其餘每期：
              {baseMonthlyAmount.toLocaleString()} 元
            </p>
          </div>
        </div>

        {/* 日期 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="font-semibold">消費日期</label>
            <input
              type="date"
              className="w-full rounded-2xl border px-3 py-2"
              value={purchaseDate || ""}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>
          <div>
            <label className="font-semibold">入帳日</label>
            <input
              type="date"
              className="w-full rounded-2xl border px-3 py-2"
              value={startDate || ""}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="font-semibold">繳費截止日</label>
            <input
              type="date"
              className="w-full rounded-2xl border px-3 py-2"
              value={endDate || ""}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* 按鈕 */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-2xl border px-4 py-2"
          >
            取消
          </button>
          <button
            type="submit"
            className="rounded-2xl bg-primary-500 px-5 py-3 text-white"
          >
            儲存變更
          </button>
        </div>
      </form>
    </section>
  );
}