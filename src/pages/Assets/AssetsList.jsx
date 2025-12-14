import { useMemo, useState } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";

const TYPES = [
  { value: "bank", label: "銀行" },
  { value: "cash", label: "現金" },
  { value: "mobile", label: "行動支付" },
];

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v || "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export default function AssetsList() {
  const {
    state,
    addAccount,
    deleteAccount,
    addMobileWallet,
    deleteMobileWallet,
  } = useStore();

  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const mobileWallets = Array.isArray(state?.mobileWallets) ? state.mobileWallets : [];

  const [form, setForm] = useState({
    name: "",
    type: "bank",
    balance: "",
    includeInNetWorth: true,
  });

  const rows = useMemo(() => {
    const a = accounts.map(x => ({ ...x, __kind: "account" }));
    const w = mobileWallets.map(x => ({ ...x, __kind: "wallet" }));
    return [...a, ...w].sort((p, q) => (q.createdAt || "").localeCompare(p.createdAt || ""));
  }, [accounts, mobileWallets]);

  const onAdd = () => {
    const name = form.name.trim();
    if (!name) return;

    const payload = {
      name,
      type: form.type === "mobile" ? "mobile" : form.type,
      balance: toNumber(form.balance),
      includeInNetWorth: !!form.includeInNetWorth,
    };

    if (form.type === "mobile") {
      addMobileWallet(payload);
    } else {
      addAccount(payload);
    }

    setForm({ name: "", type: "bank", balance: "", includeInNetWorth: true });
  };

  const onDelete = (item) => {
    if (item.__kind === "wallet") deleteMobileWallet(item.id);
    else deleteAccount(item.id);
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      <h3 className="font-semibold mb-2">帳戶列表</h3>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-4 mb-4">
        <input
          value={form.name}
          onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
          placeholder="帳戶名稱"
          className="border px-2 py-1 rounded"
        />
        <select
          value={form.type}
          onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))}
          className="border px-2 py-1 rounded"
        >
          {TYPES.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <input
          value={form.balance}
          onChange={(e) => setForm(f => ({ ...f, balance: e.target.value }))}
          placeholder="初始餘額"
          className="border px-2 py-1 rounded"
          inputMode="decimal"
        />
        <button
          onClick={onAdd}
          className="bg-blue-600 text-white px-3 py-1 rounded"
        >
          新增
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="text-gray-500 text-sm">尚無帳戶</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((a) => (
            <li key={a.id} className="flex items-center justify-between border-b pb-1">
              <div>
                <div className="font-medium">{a.name}</div>
                <div className="text-xs text-gray-500">
                  {(a.type === "mobile" ? "行動支付" : a.type)}｜餘額 ${toNumber(a.balance).toLocaleString()}
                </div>
              </div>

              <button
                onClick={() => onDelete(a)}
                className="text-red-500 text-sm"
              >
                刪除
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
