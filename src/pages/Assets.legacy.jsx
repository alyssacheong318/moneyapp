import { useMemo, useState } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { toMonthKey } from "../utils/monthlySummary.js";

const ACCOUNT_TYPES = [
  { value: "cash", label: "現金 / 錢包" },
  { value: "bank", label: "銀行活存 / 定存" },
  { value: "investment", label: "投資帳戶（股票 / ETF）" },
  { value: "credit", label: "信用卡餘額 / 負債" },
  { value: "other", label: "其他資產 / 負債" },
];

function formatCurrency(v) {
  const n = Number(v) || 0;
  return n.toLocaleString("zh-TW");
}


function MobileWalletForm({ onSubmit }) {
  const [name, setName] = useState("");
  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setName("");
  };
  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 text-xs">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="例如：悠遊付、LINE Pay"
        className="flex-1 rounded-2xl border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
      />
      <button
        type="submit"
        className="rounded-2xl bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
      >
        新增
      </button>
    </form>
  );
}


export default function AssetsPage() {
  const { state, addAccount, updateAccount, deleteAccount, addMobileWallet, updateMobileWallet, deleteMobileWallet } = useStore();
  const accounts = Array.isArray(state.accounts) ? state.accounts : [];
  const cards = Array.isArray(state.cards) ? state.cards : [];
  const mobileWallets = Array.isArray(state.mobileWallets) ? state.mobileWallets : [];

  const transactions = Array.isArray(state.transactions) ? state.transactions : [];

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const thisMonthKey = toMonthKey(todayStr);

  // v18：帳戶表單支援編輯模式
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    type: "bank",
    balance: "",
    includeInNetWorth: true,
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      type: "bank",
      balance: "",
      includeInNetWorth: true,
    });
  };


  // v19：帳戶間轉帳（僅在前端調整餘額）
  const [transferForm, setTransferForm] = useState({
    fromId: "",
    toId: "",
    amount: "",
    note: "",
  });
  const [transferHistory, setTransferHistory] = useState([]);

  const handleTransferChange = (field, value) => {
    setTransferForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    const fromId = transferForm.fromId;
    const toId = transferForm.toId;
    const amount = Number(transferForm.amount) || 0;

    if (!fromId || !toId || fromId === toId || !amount) return;

    const fromAcc = accounts.find((a) => a.id === fromId);
    const toAcc = accounts.find((a) => a.id === toId);
    if (!fromAcc || !toAcc) return;

    const fromBalance = Number(fromAcc.balance) || 0;
    if (fromBalance < amount) {
      // 餘額不足就不轉帳（未使用 alert，避免打斷體驗）
      return;
    }

    updateAccount(fromAcc.id, { balance: fromBalance - amount });
    const toBalance = Number(toAcc.balance) || 0;
    updateAccount(toAcc.id, { balance: toBalance + amount });

    const record = {
      id: crypto.randomUUID(),
      fromId,
      toId,
      amount,
      note: transferForm.note?.trim() || "",
      date: new Date().toISOString().slice(0, 10),
    };
    setTransferHistory((list) => [record, ...list]);

    setTransferForm({
      fromId: "",
      toId: "",
      amount: "",
      note: "",
    });
  };
  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    const balance = Number(form.balance) || 0;

    if (editingId) {
      // 編輯模式：更新既有帳戶
      updateAccount(editingId, {
        name,
        type: form.type,
        balance,
        includeInNetWorth: form.includeInNetWorth,
      });
    } else {
      // 新增模式：建立新帳戶
      addAccount({
        name,
        type: form.type,
        balance,
        includeInNetWorth: form.includeInNetWorth,
      });
    }

    resetForm();
  };

  const netWorth = useMemo(
    () =>
      accounts.reduce((sum, acc) => {
        if (!acc.includeInNetWorth) return sum;
        const val = Number(acc.balance) || 0;
        if (acc.type === "credit") {
          return sum - Math.abs(val);
        }
        return sum + val;
      }, 0),
    [accounts]
  );

  const totalAssets = useMemo(
    () =>
      accounts.reduce((sum, acc) => {
        const val = Number(acc.balance) || 0;
        return sum + val;
      }, 0),
    [accounts]
  );

  // 各帳戶類型小計（用於資產分佈展示）
  const accountTypeSummary = useMemo(() => {
    const summary = {
      cash: 0,
      bank: 0,
      investment: 0,
      credit: 0,
      other: 0,
    };
    accounts.forEach((acc) => {
      const val = Number(acc.balance) || 0;
      const t = acc.type || "other";
      if (!Object.prototype.hasOwnProperty.call(summary, t)) {
        summary[t] = 0;
      }
      summary[t] += val;
    });
    return summary;
  }, [accounts]);

  // 各行動支付錢包在「本月」的支出統計（只計入支出交易）
  const mobileWalletStats = useMemo(() => {
    const monthKey = thisMonthKey;
    const map = new Map();
    mobileWallets.forEach((w) => {
      map.set(w.id, { total: 0, count: 0 });
    });

    if (!monthKey) return map;

    transactions.forEach((tx) => {
      if (!tx || !tx.date) return;
      if (tx.flowType !== "expense") return;
      if (!tx.mobileWalletId) return;
      if (toMonthKey(tx.date) !== monthKey) return;

      const stat = map.get(tx.mobileWalletId) || { total: 0, count: 0 };
      stat.total += Number(tx.amount) || 0;
      stat.count += 1;
      map.set(tx.mobileWalletId, stat);
    });

    return map;
  }, [mobileWallets, transactions, thisMonthKey]);

  return (
    <section className="space-y-4">
      <header className="pt-2">
        <h2 className="text-lg font-semibold tracking-tight">資產總覽</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          管理現金、銀行帳戶、投資與負債，快速查看目前淨資產。
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl bg-emerald-600 px-5 py-5 text-white shadow-soft">
          <div className="text-xs/5 opacity-80">目前估計淨資產</div>
          <div className="mt-2 text-3xl font-semibold tracking-tight">
            {formatCurrency(netWorth)} 元
          </div>
          <div className="mt-2 text-[11px] opacity-80">
            已勾選「計入淨資產」之帳戶會納入計算；負債以負數計算。
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white px-5 py-5 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            帳戶總額（未區分正負）
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {formatCurrency(totalAssets)} 元
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            所有帳戶餘額的單純加總。
          </div>
        </div>
      
      <div className="mt-2 grid gap-2 text-[11px] text-slate-600 dark:text-slate-300 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
          <div className="mb-0.5 font-medium text-xs">現金 / 錢包</div>
          <div>{formatCurrency(accountTypeSummary.cash)} 元</div>
        </div>
        <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
          <div className="mb-0.5 font-medium text-xs">銀行帳戶</div>
          <div>{formatCurrency(accountTypeSummary.bank)} 元</div>
        </div>
        <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
          <div className="mb-0.5 font-medium text-xs">投資帳戶</div>
          <div>{formatCurrency(accountTypeSummary.investment)} 元</div>
        </div>
        <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
          <div className="mb-0.5 font-medium text-xs">信用卡 / 負債</div>
          <div>{formatCurrency(accountTypeSummary.credit)} 元</div>
        </div>
        <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
          <div className="mb-0.5 font-medium text-xs">其他資產 / 負債</div>
          <div>{formatCurrency(accountTypeSummary.other)} 元</div>
        </div>
      </div>
</div>

      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold">{editingId ? "編輯帳戶" : "新增帳戶"}</h3>
        <form className="space-y-3" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              帳戶名稱
            </label>
            <input
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              placeholder="例如：玉山活存、證券帳戶、現金錢包"
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                類型
              </label>
              <select
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={form.type}
                onChange={(e) => handleChange("type", e.target.value)}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                目前餘額
              </label>
              <input
                type="number"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm dark:border-slate-700 dark:bg-slate-900"
                placeholder="0"
                value={form.balance}
                onChange={(e) => handleChange("balance", e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.includeInNetWorth}
                onChange={(e) =>
                  handleChange("includeInNetWorth", e.target.checked)
                }
              />
              計入淨資產
            </label>
            <button
              type="submit"
              className="rounded-2xl bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
            >
              {editingId ? "儲存變更" : "新增帳戶"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="ml-2 rounded-2xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200"
              >
                取消編輯
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold mb-1">帳戶列表</h3>
        {accounts.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            尚未新增任何帳戶。
          </p>
        ) : (
          <ul className="space-y-2">
            {accounts.map((acc) => (
              <li
                key={acc.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-slate-900/60"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{acc.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                      {
                        ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label ??
                        "帳戶"
                      }
                    </span>
                    {acc.includeInNetWorth && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700">
                        計入淨資產
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    餘額：{formatCurrency(acc.balance)} 元
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      updateAccount(acc.id, {
                        includeInNetWorth: !acc.includeInNetWorth,
                      })
                    }
                    className="rounded-2xl border border-slate-300 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:border-slate-600"
                  >
                    {acc.includeInNetWorth ? "排除" : "納入"}
                  </button>

                  <button
                    onClick={() => {
                      setEditingId(acc.id);
                      setForm({
                        name: acc.name || "",
                        type: acc.type || "bank",
                        balance: acc.balance?.toString() ?? "",
                        includeInNetWorth:
                          typeof acc.includeInNetWorth === "boolean"
                            ? acc.includeInNetWorth
                            : true,
                      });
                    }}
                    className="rounded-2xl border border-indigo-200 px-2 py-1 text-[11px] text-indigo-700 hover:bg-indigo-50 dark:border-indigo-500/60 dark:text-indigo-200"
                  >
                    編輯
                  </button>

                  <button
                    onClick={() => deleteAccount(acc.id)}
                    className="rounded-2xl border border-red-200 px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                  >
                    刪除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* v19：帳戶間轉帳 */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="mb-2 text-sm font-semibold">帳戶間轉帳</h3>
        <form onSubmit={handleTransferSubmit} className="grid gap-3 md:grid-cols-4 md:items-end">
          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">轉出帳戶</label>
            <select
              className="w-full rounded-2xl border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
              value={transferForm.fromId}
              onChange={(e) => handleTransferChange("fromId", e.target.value)}
            >
              <option value="">請選擇</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">轉入帳戶</label>
            <select
              className="w-full rounded-2xl border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
              value={transferForm.toId}
              onChange={(e) => handleTransferChange("toId", e.target.value)}
            >
              <option value="">請選擇</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">金額</label>
            <input
              type="number"
              min="0"
              className="w-full rounded-2xl border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
              value={transferForm.amount}
              onChange={(e) => handleTransferChange("amount", e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">備註（選填）</label>
            <input
              type="text"
              className="w-full rounded-2xl border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900"
              value={transferForm.note}
              onChange={(e) => handleTransferChange("note", e.target.value)}
            />
          </div>

          <div className="mt-2 md:mt-0">
            <button
              type="submit"
              className="w-full rounded-2xl bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
            >
              確認轉帳
            </button>
          </div>
        </form>

        {transferHistory.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-700">
            <div className="mb-1 font-medium text-slate-600 dark:text-slate-200">
              近期轉帳紀錄
            </div>
            <ul className="space-y-1">
              {transferHistory.map((t) => {
                const fromAcc = accounts.find((a) => a.id === t.fromId);
                const toAcc = accounts.find((a) => a.id === t.toId);
                return (
                  <li key={t.id} className="flex justify-between">
                    <span>
                      {t.date} · {fromAcc?.name ?? "?"} → {toAcc?.name ?? "?"}
                      {" · "}
                      {formatCurrency(t.amount)} 元
                      {t.note ? ` · ${t.note}` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>


      {/* v21：行動支付綁定管理 */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">行動支付綁定</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              新增悠遊付、LINE Pay、街口等錢包，並勾選對應的來源帳戶 / 信用卡。
            </p>
          </div>
        </div>

        {/* 新增行動支付錢包 */}
        <MobileWalletForm
          onSubmit={(name) => {
            if (!name.trim()) return;
            addMobileWallet({ name: name.trim() });
          }}
        />

        {/* 列表：每個錢包綁定來源 */}
        {mobileWallets.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            尚未新增任何行動支付錢包。
          </p>
        ) : (
          <div className="space-y-3">
            {mobileWallets.map((wallet) => (
              <div
                key={wallet.id}
                className="space-y-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-xs text-slate-800 dark:text-slate-100">
                    {wallet.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`刪除「${wallet.name}」？`)) {
                        deleteMobileWallet(wallet.id);
                      }
                    }}
                    className="rounded-2xl border border-slate-300 px-2 py-0.5 text-[11px] text-slate-500 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    刪除
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  本月支出 {formatCurrency(mobileWalletStats.get(wallet.id)?.total || 0)} 元（
                  {mobileWalletStats.get(wallet.id)?.count || 0} 筆）
                </div>

                {/* 綁定帳戶 */}
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    綁定帳戶
                  </div>
                  {accounts.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      尚未新增任何帳戶。
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {accounts.map((acc) => {
                        const checked =
                          Array.isArray(wallet.linkedAccountIds) &&
                          wallet.linkedAccountIds.includes(acc.id);
                        return (
                          <label
                            key={acc.id}
                            className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-600 dark:bg-slate-900"
                          >
                            <input
                              type="checkbox"
                              className="h-3 w-3 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-500"
                              checked={checked}
                              onChange={(e) => {
                                const nextIds = new Set(
                                  Array.isArray(wallet.linkedAccountIds)
                                    ? wallet.linkedAccountIds
                                    : []
                                );
                                if (e.target.checked) {
                                  nextIds.add(acc.id);
                                } else {
                                  nextIds.delete(acc.id);
                                }
                                updateMobileWallet(wallet.id, {
                                  linkedAccountIds: Array.from(nextIds),
                                });
                              }}
                            />
                            <span className="text-[11px]">
                              {acc.name || "未命名帳戶"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 綁定信用卡 */}
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    綁定信用卡
                  </div>
                  {cards.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      尚未新增任何信用卡。
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {cards.map((card) => {
                        const checked =
                          Array.isArray(wallet.linkedCardIds) &&
                          wallet.linkedCardIds.includes(card.id);
                        return (
                          <label
                            key={card.id}
                            className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-600 dark:bg-slate-900"
                          >
                            <input
                              type="checkbox"
                              className="h-3 w-3 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-500"
                              checked={checked}
                              onChange={(e) => {
                                const nextIds = new Set(
                                  Array.isArray(wallet.linkedCardIds)
                                    ? wallet.linkedCardIds
                                    : []
                                );
                                if (e.target.checked) {
                                  nextIds.add(card.id);
                                } else {
                                  nextIds.delete(card.id);
                                }
                                updateMobileWallet(wallet.id, {
                                  linkedCardIds: Array.from(nextIds),
                                });
                              }}
                            />
                            <span className="text-[11px]">
                              {card.bankName
                                ? `${card.bankName}·${card.name}`
                                : card.name || "未命名卡片"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
