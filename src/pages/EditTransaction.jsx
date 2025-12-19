import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore";

const PAYMENT_TYPES = [
  { value: "cash", label: "現金" },
  { value: "mobile", label: "行動支付" },
  { value: "bank", label: "銀行" },
  { value: "credit", label: "信用卡" },
];

function normalizeDateInput(value) {
  if (!value) return "";
  // already yyyy-mm-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // yyyy/mm/dd
  const m = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (m) {
    const y = m[1];
    const mm = String(m[2]).padStart(2, "0");
    const dd = String(m[3]).padStart(2, "0");
    return `${y}-${mm}-${dd}`;
  }
  // fallback: try Date
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "";
  const y = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

function formatToStoreDate(value) {
  // input yyyy-mm-dd -> store yyyy/mm/dd
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replaceAll("-", "/");
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(value)) return value;
  return value;
}

export default function EditTransactionPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const { state, updateTransaction, deleteTransaction } = useStore();

  const tx = useMemo(
    () => state.transactions.find((t) => String(t.id) === String(id)),
    [state.transactions, id]
  );

  const cards = state.cards || [];
  const accounts = state.accounts || [];

  const [flowType, setFlowType] = useState(tx?.flowType || "expense");
  // Canonical field on transactions is `title`.
  // Keep `name` as a backward-compatible alias for older saved data.
  const [name, setName] = useState(tx?.title ?? tx?.name ?? "");
  const [date, setDate] = useState(normalizeDateInput(tx?.date) || "");
  const [amount, setAmount] = useState(tx?.amount ?? 0);
  const [paymentType, setPaymentType] = useState(tx?.paymentType || "cash");
  const [accountId, setAccountId] = useState(tx?.accountId || "");
  const [cardId, setCardId] = useState(tx?.cardId || "");
  const [category, setCategory] = useState(tx?.category || "");
  const [note, setNote] = useState(tx?.note || "");

  // When route changes or store reloads, sync form state.
  useEffect(() => {
    if (!tx) return;
    setFlowType(tx.flowType || "expense");
    setName(tx.title ?? tx.name ?? "");
    setDate(normalizeDateInput(tx.date) || "");
    setAmount(tx.amount ?? 0);
    setPaymentType(tx.paymentType || "cash");
    setAccountId(tx.accountId || "");
    setCardId(tx.cardId || "");
    setCategory(tx.category || "");
    setNote(tx.note || "");
  }, [tx]);

  const isExpense = flowType === "expense";
  const isCredit = isExpense && paymentType === "credit";

  const expenseSourceAccounts = useMemo(
    () => accounts.filter((a) => a.type !== "bank" || true),
    [accounts]
  );
  const incomeTargetAccounts = useMemo(
    () => accounts,
    [accounts]
  );

  const title = isExpense ? "編輯消費" : "編輯收入";

  const onSave = () => {
    if (!tx) return;
    const cleanName = String(name || "").trim();
    const cleanDate = formatToStoreDate(date);
    const cleanAmount = Number(amount);

    if (!cleanName) {
      alert("請輸入名稱");
      return;
    }
    if (!cleanDate) {
      alert("請選擇日期");
      return;
    }
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      alert("金額需大於 0");
      return;
    }

    const next = {
      title: cleanName,
      name: cleanName,
      date: cleanDate,
      amount: cleanAmount,
      flowType,
      paymentType: isExpense ? paymentType : "bank",
      category: String(category || "").trim(),
      note: String(note || "").trim(),
      // For expenses: either cardId or accountId is required.
      // For incomes: accountId is required.
      accountId: isExpense ? (isCredit ? "" : accountId) : accountId,
      cardId: isExpense ? (isCredit ? cardId : "") : "",
    };

    // Basic required fields
    if (isExpense && isCredit && !next.cardId) {
      alert("請選擇信用卡");
      return;
    }
    if ((!isExpense || !isCredit) && !next.accountId) {
      alert(isExpense ? "請選擇來源帳戶" : "請選擇入帳帳戶");
      return;
    }

    updateTransaction(tx.id, next);
    nav("/transactions");
  };

  const onDelete = () => {
    if (!tx) return;
    if (!confirm("確定要刪除這筆紀錄？")) return;
    deleteTransaction(tx.id);
    nav("/transactions");
  };

  if (!tx) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-semibold">找不到這筆紀錄</h1>
        <p className="mt-2 text-slate-600">可能已刪除或資料尚未載入完成。</p>
        <button
          className="mt-4 rounded-xl border px-4 py-2"
          onClick={() => nav("/transactions")}
        >
          返回消費
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div className="flex gap-2">
          <button className="rounded-xl border px-4 py-2" onClick={() => nav(-1)}>
            返回
          </button>
        </div>
      </div>

      <div className="rounded-3xl border bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-xl border px-3 py-2 text-sm ${
              flowType === "expense" ? "bg-slate-900 text-white" : "bg-white"
            }`}
            onClick={() => setFlowType("expense")}
          >
            支出
          </button>
          <button
            type="button"
            className={`rounded-xl border px-3 py-2 text-sm ${
              flowType === "income" ? "bg-slate-900 text-white" : "bg-white"
            }`}
            onClick={() => setFlowType("income")}
          >
            收入
          </button>
        </div>

        <div className="grid gap-4">
          <div>
            <label className="text-sm font-medium">名稱</label>
            <input
              className="mt-1 w-full rounded-2xl border px-4 py-3"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：午餐、薪資、退稅"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-medium">日期</label>
              <input
                type="date"
                className="mt-1 w-full rounded-2xl border px-4 py-3"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">金額</label>
              <input
                type="number"
                className="mt-1 w-full rounded-2xl border px-4 py-3"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={0}
              />
            </div>
          </div>

          {isExpense ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">支付方式</label>
                  <select
                    className="mt-1 w-full rounded-2xl border px-4 py-3"
                    value={paymentType}
                    onChange={(e) => setPaymentType(e.target.value)}
                  >
                    {PAYMENT_TYPES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                {isCredit ? (
                  <div>
                    <label className="text-sm font-medium">信用卡</label>
                    <select
                      className="mt-1 w-full rounded-2xl border px-4 py-3"
                      value={cardId}
                      onChange={(e) => setCardId(e.target.value)}
                    >
                      <option value="">請選擇卡片</option>
                      {cards.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-sm font-medium">來源帳戶</label>
                    <select
                      className="mt-1 w-full rounded-2xl border px-4 py-3"
                      value={accountId}
                      onChange={(e) => setAccountId(e.target.value)}
                    >
                      <option value="">請選擇帳戶</option>
                      {expenseSourceAccounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium">分類（選填）</label>
                <input
                  className="mt-1 w-full rounded-2xl border px-4 py-3"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="餐飲 / 交通 / 網購…"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-sm font-medium">入帳帳戶</label>
                <select
                  className="mt-1 w-full rounded-2xl border px-4 py-3"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                >
                  <option value="">請選擇帳戶</option>
                  {incomeTargetAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">分類（選填）</label>
                <input
                  className="mt-1 w-full rounded-2xl border px-4 py-3"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="薪資 / 退稅 / 其他…"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-sm font-medium">備註（選填）</label>
            <textarea
              className="mt-1 w-full rounded-2xl border px-4 py-3"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="可補充說明：活動、對象、備註等"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <button className="rounded-xl border px-4 py-2" onClick={() => nav("/transactions")}
          >
            取消
          </button>

          <div className="flex gap-2">
            <button className="rounded-xl border border-rose-200 px-4 py-2 text-rose-600" onClick={onDelete}>
              刪除
            </button>
            <button className="rounded-xl bg-teal-600 px-5 py-2 text-white" onClick={onSave}>
              儲存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
