import { useState } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";
import { useNavigate } from "react-router-dom";

export default function MobileWalletSettings() {
  const navigate = useNavigate();

  const {
    state: { mobileWallets, accounts, cards },
    updateMobileWalletBindings,
  } = useStore();

  const [editingId, setEditingId] = useState(null);
  const wallet = mobileWallets.find((w) => w.id === editingId);

  const [linkedAccountIds, setLinkedAccountIds] = useState([]);
  const [linkedCardIds, setLinkedCardIds] = useState([]);

  const startEdit = (w) => {
    setEditingId(w.id);
    setLinkedAccountIds(w.linkedAccountIds || []);
    setLinkedCardIds(w.linkedCardIds || []);
  };

  const toggle = (list, setList, id) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const save = () => {
    updateMobileWalletBindings(editingId, {
      linkedAccountIds,
      linkedCardIds,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6 px-4 pb-6 pt-4">
      {/* Header / Breadcrumb */}
      <div className="mb-4 flex items-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="text-slate-600 hover:text-indigo-600"
        >
          ← 返回設定
        </button>
        <span className="text-slate-400">/</span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          行動支付設定
        </span>
      </div>

      <header>
        <h2 className="text-lg font-semibold">行動支付設定</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          設定行動支付可使用的銀行帳戶與信用卡。
        </p>
      </header>

      {/* 行動支付清單 */}
      <div className="space-y-3">
        {mobileWallets.map((w) => (
          <div
            key={w.id}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="font-medium">{w.name}</div>
            <button
              type="button"
              onClick={() => startEdit(w)}
              className="text-sm text-blue-600 hover:underline"
            >
              編輯
            </button>
          </div>
        ))}
      </div>

      {/* 編輯區 */}
      {wallet && (
        <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="font-semibold">編輯 {wallet.name}</h3>

          {/* 銀行帳戶 */}
          <div>
            <div className="mb-2 text-sm">可綁定銀行帳戶</div>
            <div className="space-y-2">
              {accounts.map((a) => (
                <label key={a.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={linkedAccountIds.includes(a.id)}
                    onChange={() =>
                      toggle(linkedAccountIds, setLinkedAccountIds, a.id)
                    }
                  />
                  {a.name}
                </label>
              ))}
            </div>
          </div>

          {/* 信用卡 */}
          <div>
            <div className="mb-2 text-sm">可綁定信用卡</div>
            <div className="space-y-2">
              {cards.map((c) => (
                <label key={c.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={linkedCardIds.includes(c.id)}
                    onChange={() =>
                      toggle(linkedCardIds, setLinkedCardIds, c.id)
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={save}
              className="rounded-xl bg-blue-600 px-4 py-2 text-white"
            >
              儲存設定
            </button>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="rounded-xl bg-slate-200 px-4 py-2 dark:bg-slate-700"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
