
import { useMemo, useState } from "react";

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v || "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatWithComma(v) {
  const n = toNumber(v);
  return n ? n.toLocaleString("zh-TW") : "";
}

export default function TransferForm({
  accounts = [],
  initial = null,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() => ({
    fromAccountId: initial?.fromAccountId || "",
    toAccountId: initial?.toAccountId || "",
    amount: initial?.amount != null ? String(initial.amount) : "",
    date: initial?.date || new Date().toISOString().slice(0, 10),
    note: initial?.note || "",
  }));

  const errors = useMemo(() => {
    const errs = {};
    const amt = Math.abs(toNumber(form.amount));
    if (!form.fromAccountId) errs.fromAccountId = "請選擇轉出帳戶";
    if (!form.toAccountId) errs.toAccountId = "請選擇轉入帳戶";
    if (form.fromAccountId && form.toAccountId && form.fromAccountId === form.toAccountId) {
      errs.toAccountId = "轉出/轉入不可相同";
    }
    if (!(amt > 0)) errs.amount = "金額需大於 0";
    return errs;
  }, [form]);

  const canSubmit = Object.keys(errors).length === 0;

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel?.();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (!canSubmit) return;
      onSubmit?.({
        ...form,
        amount: Math.abs(toNumber(form.amount)),
      });
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    onSubmit?.({
      ...form,
      amount: Math.abs(toNumber(form.amount)),
    });
  };

  const accountOptions = accounts || [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-2 text-sm font-semibold">轉帳</div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
        <div>
          <select
            value={form.fromAccountId}
            onChange={(e) => setForm((f) => ({ ...f, fromAccountId: e.target.value }))}
            onKeyDown={onKeyDown}
            className="w-full rounded border px-2 py-1"
          >
            <option value="">轉出帳戶</option>
            {accountOptions
              .filter((a) => a?.id && a.id !== form.toAccountId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
          {errors.fromAccountId && <div className="mt-1 text-xs text-red-500">{errors.fromAccountId}</div>}
        </div>

        <div>
          <select
            value={form.toAccountId}
            onChange={(e) => setForm((f) => ({ ...f, toAccountId: e.target.value }))}
            onKeyDown={onKeyDown}
            className="w-full rounded border px-2 py-1"
          >
            <option value="">轉入帳戶</option>
            {accountOptions
              .filter((a) => a?.id && a.id !== form.fromAccountId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
          {errors.toAccountId && <div className="mt-1 text-xs text-red-500">{errors.toAccountId}</div>}
        </div>

        <div>
          <input
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value.replace(/[^0-9,]/g, "") }))}
            onBlur={() => setForm((f) => ({ ...f, amount: formatWithComma(f.amount) }))}
            onKeyDown={onKeyDown}
            placeholder="金額"
            inputMode="numeric"
            className="w-full rounded border px-2 py-1 text-right tabular-nums"
          />
          {errors.amount && <div className="mt-1 text-xs text-red-500">{errors.amount}</div>}
        </div>

        <div>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            onKeyDown={onKeyDown}
            className="w-full rounded border px-2 py-1"
          />
        </div>

        <div className="flex gap-2">
          <input
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            onKeyDown={onKeyDown}
            placeholder="備註（可選）"
            className="w-full rounded border px-2 py-1"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="whitespace-nowrap rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
          >
            送出
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="whitespace-nowrap rounded border px-3 py-1"
          >
            取消
          </button>
        </div>
      </div>

      <div className="mt-2 text-xs text-slate-500">
        Enter：送出｜ESC：取消（轉帳不計入支出分類）
      </div>
    </div>
  );
}
