import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";

export default function EditCardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateCard, deleteCard } = useStore();

  const card = (state.cards || []).find((c) => c.id === id);
  if (!card) {
    return (
      <section className="px-4 py-4">
        <p className="text-sm text-red-600">找不到該信用卡。</p>
      </section>
    );
  }

  const [name, setName] = useState(card.name || "");
  const [creditLimit, setCreditLimit] = useState(card.creditLimit ?? "");
  const [closingDay, setClosingDay] = useState(card.closingDay ?? "");
  const [dueDay, setDueDay] = useState(card.dueDay ?? "");
  const [note, setNote] = useState(card.note || "");

  const handleSubmit = (e) => {
    e.preventDefault();

    updateCard(id, {
      name: name.trim() || "未命名卡片",
      creditLimit: Number(creditLimit) || 0,
      closingDay: Number(closingDay) || null,
      dueDay: Number(dueDay) || null,
      note: note || ""
    });

    navigate(`/cards/${id}/detail`);
  };

  const handleDelete = () => {
    if (!window.confirm("確定要刪除此卡片嗎？相關分期與交易不會被刪除。")) return;
    deleteCard(id);
    navigate("/cards");
  };

  return (
    <section className="px-4 pb-6 pt-4 space-y-4">
      <header>
        <h2 className="text-lg font-semibold tracking-tight">編輯信用卡</h2>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900"
      >
        <div>
          <label className="mb-1 block text-sm font-semibold">卡片名稱</label>
          <input
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">信用額度</label>
          <input
            type="number"
            className="input"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">結帳日</label>
            <input
              type="number"
              min="1"
              max="31"
              className="input"
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">繳款日</label>
            <input
              type="number"
              min="1"
              max="31"
              className="input"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">備註（選填）</label>
          <textarea
            className="input"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="flex justify-between pt-2 text-xs">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-gray"
          >
            取消
          </button>

          <div className="space-x-2">
            <button
              type="button"
              onClick={handleDelete}
              className="btn-danger"
            >
              刪除卡片
            </button>

            <button
              type="submit"
              className="btn-primary"
            >
              儲存
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
