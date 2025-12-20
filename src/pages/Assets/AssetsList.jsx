import { useMemo, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useStore } from "../../hooks/usePersistentStore.jsx";
import AssetFlowRow from "../../components/AssetFlowRow.jsx";

const TYPES = [
  { value: "bank", label: "銀行" },
  { value: "cash", label: "現金" },
  { value: "mobile", label: "行動支付" },
];

function toNumber(v) {
  const n =
    typeof v === "number"
      ? v
      : Number(String(v || "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n) {
  return `NT$ ${toNumber(n).toLocaleString()}`;
}

export default function AssetsList() {
  const {
    state,
    addAccount,
    updateAccount,
    deleteAccount,
    addMobileWallet,
    updateMobileWallet,
    deleteMobileWallet,
  } = useStore();

  const location = useLocation();

  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const mobileWallets = Array.isArray(state?.mobileWallets)
    ? state.mobileWallets
    : [];
  const transactions = Array.isArray(state?.transactions)
    ? state.transactions
    : [];

  /* ===== 新增 / 編輯表單 ===== */
  const [form, setForm] = useState({
    name: "",
    type: "bank",
    balance: "",
    includeInNetWorth: true,
  });

  const [editingItem, setEditingItem] = useState(null);
  const [expanded, setExpanded] = useState({});

  /* ===== 帳戶＋行動支付 ===== */
  const rows = useMemo(() => {
    const a = accounts.map((x) => ({ ...x, __kind: "account" }));
    const w = mobileWallets.map((x) => ({ ...x, __kind: "wallet" }));
    return [...a, ...w];
  }, [accounts, mobileWallets]);

  /* ===== 關聯交易 ===== */
  const linkedTxByAccountId = useMemo(() => {
    const map = {};
    const push = (id, tx) => {
      if (!id) return;
      if (!map[id]) map[id] = [];
      map[id].push(tx);
    };

    for (const t of transactions) {
      if (t.accountId) push(t.accountId, t);
      if (t.fromAccountId) push(t.fromAccountId, t);
      if (t.toAccountId) push(t.toAccountId, t);
    }

    return map;
  }, [transactions]);

  /* ===== 從交易頁自動展開 ===== */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const openId = params.get("openAccountId");
    if (!openId) return;

    setExpanded((p) => ({ ...p, [openId]: true }));

    setTimeout(() => {
      document
        .getElementById(`asset-row-${openId}`)
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, [location.search]);

  /* ===== 刪除 ===== */
  const onDelete = (item) => {
    const count = (linkedTxByAccountId[item.id] || []).length;
    const msg =
      count > 0
        ? `⚠️ 此帳戶關聯 ${count} 筆交易，刪除後將失去關聯。\n\n仍要刪除嗎？`
        : "確定要刪除此帳戶嗎？";

    if (!window.confirm(msg)) return;

    item.__kind === "wallet"
      ? deleteMobileWallet(item.id)
      : deleteAccount(item.id);
  };

  /* ===== 編輯 ===== */
  const onEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name || "",
      type: item.__kind === "wallet" ? "mobile" : item.type || "bank",
      balance: String(item.balance ?? ""),
      includeInNetWorth: item.includeInNetWorth !== false,
    });
  };

  /* ===== 新增 ===== */
  const onCreate = (kind) => {
    setEditingItem({ __kind: kind });
    setForm({
      name: "",
      type: kind === "wallet" ? "mobile" : "bank",
      balance: "",
      includeInNetWorth: true,
    });
  };

  const onSubmit = () => {
    const payload = {
      name: form.name.trim(),
      balance: toNumber(form.balance),
      includeInNetWorth: form.includeInNetWorth,
    };

    if (!payload.name) return alert("請輸入名稱");

    if (editingItem?.id) {
      editingItem.__kind === "wallet"
        ? updateMobileWallet(editingItem.id, payload)
        : updateAccount(editingItem.id, {
            ...payload,
            type: form.type,
          });
    } else {
      editingItem.__kind === "wallet"
        ? addMobileWallet(payload)
        : addAccount({ ...payload, type: form.type });
    }

    setEditingItem(null);
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      {/* ===== 標題 ===== */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">帳戶列表</h3>
        <div className="flex gap-2">
          <button
            onClick={() => onCreate("account")}
            className="text-sm rounded px-3 py-1 bg-slate-100"
          >
            ＋ 新增帳戶
          </button>
          <button
            onClick={() => onCreate("wallet")}
            className="text-sm rounded px-3 py-1 bg-slate-100"
          >
            ＋ 行動支付
          </button>
        </div>
      </div>

      {/* ===== 列表 ===== */}
      <ul className="space-y-3">
        {rows.map((a) => (
          <li key={a.id} id={`asset-row-${a.id}`} className="border-b pb-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-medium">{a.name}</div>
                <div className="text-sm text-slate-600 mt-0.5">
                  餘額：{formatMoney(a.balance)}
                </div>
                <button
                  className="text-xs underline mt-1"
                  onClick={() =>
                    setExpanded((s) => ({ ...s, [a.id]: !s[a.id] }))
                  }
                >
                  關聯 {(linkedTxByAccountId[a.id] || []).length} 筆交易{" "}
                  {expanded[a.id] ? "▾" : "▸"}
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => onEdit(a)}
                  className="text-sm text-slate-600"
                >
                  編輯
                </button>
                <button
                  onClick={() => onDelete(a)}
                  className="text-sm text-red-500"
                >
                  刪除
                </button>
              </div>
            </div>

            {expanded[a.id] && (
              <div className="mt-3 border-t pt-3 space-y-2 text-sm">
                {(linkedTxByAccountId[a.id] || []).length === 0 && (
                  <div className="text-slate-500">
                    此帳戶目前沒有關聯交易。
                  </div>
                )}

                {(linkedTxByAccountId[a.id] || []).slice(0, 8).map((tx) => (
                  <AssetFlowRow
                    key={tx.id || `${tx.date}-${tx.title}-${tx.amount}`}
                    tx={tx}
                    accounts={accounts}
                    mobileWallets={mobileWallets}
                  />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* ===== 表單 ===== */}
      {editingItem && (
        <div className="mt-4 border-t pt-4 space-y-2">
          <div className="font-medium">
            {editingItem.id ? "編輯" : "新增"}
            {editingItem.__kind === "wallet" ? "行動支付" : "帳戶"}
          </div>

          <input
            className="w-full border rounded px-2 py-1"
            placeholder="名稱"
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
          />

          {editingItem.__kind !== "wallet" && (
            <select
              className="w-full border rounded px-2 py-1"
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
            >
              {TYPES.filter((t) => t.value !== "mobile").map(
                (t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                )
              )}
            </select>
          )}

          <input
            className="w-full border rounded px-2 py-1"
            placeholder="初始餘額"
            value={form.balance}
            onChange={(e) =>
              setForm({ ...form, balance: e.target.value })
            }
          />

          <div className="flex gap-2">
            <button
              onClick={onSubmit}
              className="px-3 py-1 rounded bg-blue-500 text-white"
            >
              儲存
            </button>
            <button
              onClick={() => setEditingItem(null)}
              className="px-3 py-1 rounded bg-slate-200"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
