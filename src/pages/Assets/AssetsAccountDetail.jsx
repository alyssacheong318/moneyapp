
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../../hooks/usePersistentStore.jsx";
import { getAssetDelta, formatSignedCurrency } from "../../utils/assetAccounting.js";

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export default function AssetsAccountDetail() {
  const { id } = useParams();
  const { state } = useStore();

  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const wallets = Array.isArray(state?.mobileWallets) ? state.mobileWallets : [];
  const txs = Array.isArray(state?.transactions) ? state.transactions : [];

  const account =
    accounts.find((a) => a?.id === id) || wallets.find((w) => w?.id === id);

  const [expanded, setExpanded] = useState({});

  const rows = useMemo(() => {
    const mine = txs.filter((t) => t && (t.accountId === id || t.mobileWalletId === id));
    // group transfers
    const byTransfer = new Map();
    const singles = [];

    for (const t of mine) {
      if (t.transferId) {
        const arr = byTransfer.get(t.transferId) || [];
        arr.push(t);
        byTransfer.set(t.transferId, arr);
      } else {
        singles.push(t);
      }
    }

    const groups = Array.from(byTransfer.entries()).map(([transferId, arr]) => {
      const sorted = [...arr].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
      const amount = Math.max(...sorted.map((x) => Math.abs(toNumber(x.amount))));
      const date = sorted[0]?.date || "";
      const note = sorted.map((x) => x.note).find(Boolean) || "";
      return { kind: "transfer", transferId, date, note, amount, legs: sorted };
    });

    const singleRows = singles.map((t) => {
      const delta = getAssetDelta(t);
      const { sign, value } = formatSignedCurrency(delta);
      const label = t.title || t.category || (t.flowType === "income" ? "收入" : "支出") || "交易";
      return { kind: "tx", id: t.id, date: t.date, label, sign, value, delta };
    });

    // order: newest first by date, stable fallback
    const all = [
      ...groups.map((g) => ({ ...g, sortKey: g.date || "" })),
      ...singleRows.map((r) => ({ ...r, sortKey: r.date || "" })),
    ].sort((a, b) => String(b.sortKey).localeCompare(String(a.sortKey)));

    return all;
  }, [txs, id]);

  if (!account) {
    return (
      <div className="rounded-2xl bg-white p-4 shadow">
        <Link to="/assets" className="text-sm text-blue-600">← 返回資產</Link>
        <p className="mt-3 text-sm text-gray-500">找不到此帳戶</p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <Link to="/assets" className="text-sm text-blue-600">← 返回資產</Link>

      <div className="rounded-2xl bg-white p-4 shadow">
        <h2 className="text-lg font-semibold">{account.name}</h2>
        <p className="text-sm text-gray-500">
          目前餘額：${toNumber(account.balance).toLocaleString()}
        </p>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow">
        <h3 className="font-semibold mb-2">本帳戶流水</h3>

        {rows.length === 0 ? (
          <p className="text-sm text-gray-500">尚無交易</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {rows.map((r) => {
              if (r.kind === "transfer") {
                const isOpen = !!expanded[r.transferId];
                return (
                  <li key={r.transferId} className="border-b py-2">
                    <button
                      className="w-full flex justify-between items-center text-left"
                      onClick={() => setExpanded((s) => ({ ...s, [r.transferId]: !s[r.transferId] }))}
                    >
                      <span>{r.date}｜轉帳{r.note ? `｜${r.note}` : ""}</span>
                      <span className="text-slate-600">${toNumber(r.amount).toLocaleString()} {isOpen ? "▾" : "▸"}</span>
                    </button>

                    {isOpen && (
                      <ul className="mt-2 space-y-1 pl-3 text-xs text-slate-700">
                        {r.legs.map((t) => (
                          <li key={t.id} className="flex justify-between">
                            <span>{t.title || (t.flowType === "income" ? "轉入" : "轉出")}</span>
                            <span>{(t.flowType === "income" ? "+" : "-")}${toNumber(t.amount).toLocaleString()}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              }

              const isNeg = r.delta < 0;
              return (
                <li key={r.id} className="flex justify-between border-b py-1">
                  <span>{String(r.date || "")}｜{r.label}</span>
                  <span className={isNeg ? "text-red-500" : "text-green-600"}>
                    {r.sign}${toNumber(r.value).toLocaleString()}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
