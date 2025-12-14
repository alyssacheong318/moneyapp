// src/pages/EditTransaction.jsx
import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { useEffect, useState } from "react";

const PAYMENT_TYPES = [
  { value: "cash", label: "現金" },
  { value: "mobile", label: "行動支付" },
  { value: "credit", label: "信用卡" },
];

export default function EditTransactionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateTransaction, deleteTransaction } = useStore();
  const { transactions, cards } = state;

  const origin = (transactions || []).find((t) => t.id === id) || null;

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("cash");
  const [cardId, setCardId] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");

  const isLinkedToInstallment = Boolean(origin?.linkedInstallmentId);

  useEffect(() => {
    if (!origin) return;
    setTitle(origin.title || "");
    setAmount(
      origin.amount != null ? String(origin.amount) : ""
    );
    setType(origin.type || "cash");
    setCardId(origin.cardId || "");
    setDate(origin.date || "");
    setCategory(origin.category || "");
    setNote(origin.note || "");
  }, [origin]);

  if (!origin) {
    return (
      <section className="px-4 py-4">
        <p className="text-sm text-red-600">找不到這筆消費。</p>
      </section>
    );
  }

  const handleSave = (e) => {
    e.preventDefault();
    const updated = {
      ...origin,
      title: title.trim() || "未命名消費",
      category: category.trim() || null,
      date: date || null,
      note: note || null,
    };

    if (!isLinkedToInstallment) {
      updated.amount = Number(amount) || 0;
      updated.type = type;
      updated.cardId = type === "credit" ? cardId || null : null;
    }

    updateTransaction(id, updated);
    navigate("/transactions");
  };

  const handleDelete = () => {
    if (!window.confirm("確定要刪除此筆消費嗎？")) return;
    deleteTransaction(id);
    navigate("/transactions");
  };

  return (
    <section className="px-4 pb-6 pt-4 space-y-4">
      <header>
        <h2 className="text-lg font-semibold tracking-tight">編輯消費</h2>
      </header>

      {isLinkedToInstallment && (
        <div className="mb-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          這筆消費已與「分期」資料關聯：金額與支付方式請到「分期列表」中編輯，
          此處僅能修改名稱、分類、日期與備註。
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900"
      >
        <div>
          <label className="mb-1 block text-sm font-semibold">消費名稱</label>
          <input
            type="text"
            className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">消費日期</label>
            <input
              type="date"
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">金額</label>
            <input
              type="number"
              disabled={isLinkedToInstallment}
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">支付方式</label>
            <select
              value={type}
              disabled={isLinkedToInstallment}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 disabled:bg-slate-100 dark:disabled:bg-slate-800"
            >
              {PAYMENT_TYPES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              信用卡（若為信用卡支付）
            </label>
            <select
              value={cardId || ""}
              disabled={isLinkedToInstallment || type !== "credit"}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 disabled:bg-slate-100 dark:disabled:bg-slate-800"
            >
              <option value="">未指定</option>
              {(cards || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">分類（選填）</label>
          <input
            type="text"
            className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="例如：餐飲、交通、網購…"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">備註（選填）</label>
          <textarea
            rows={3}
            className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="flex justify-between pt-2 text-xs">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-2xl border border-slate-300 px-3 py-1 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            取消
          </button>
          <div className="space-x-2">
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-2xl border border-red-300 px-3 py-1 font-medium text-red-700 hover:bg-red-50 dark:border-red-500 dark:bg-red-950/40 dark:text-red-200"
            >
              刪除
            </button>
            <button
              type="submit"
              className="rounded-2xl border border-primary-500 bg-primary-600 px-4 py-1 font-medium text-white hover:bg-primary-700 dark:border-primary-400 dark:bg-primary-500"
            >
              儲存
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
