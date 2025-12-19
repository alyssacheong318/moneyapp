
import { useMemo, useState } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";
import { getAssetDelta, formatSignedCurrency } from "../../utils/assetAccounting.js";

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function safeText(v) {
  return v == null ? "" : String(v);
}

export default function AssetsLedger() {

function getTxLabel(tx, accountMap) {
  const from = accountMap?.[tx.fromAccountId]?.name;
  const to = accountMap?.[tx.toAccountId]?.name;
  const acc = accountMap?.[tx.accountId]?.name;
  if (tx.flowType === "transfer") {
    if (from && to) return `轉帳｜${from} → ${to}`;
    if (acc) return `轉帳｜${acc}`;
    return "轉帳";
  }
  if (tx.category === "信用卡繳款" || tx.transferType === "cc_payment") {
    if (acc) return `信用卡繳款｜${acc} → 信用卡`;
    return "信用卡繳款";
  }
  if (acc) {
    const title = (tx.title || "").trim();
    return title ? `${title}｜${acc}` : acc;
  }
  return (tx.title || "").trim();
}

  const { state, safe } = useStore();
  const transactions = Array.isArray(state?.transactions) ? state.transactions : [];
  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const wallets = Array.isArray(state?.mobileWallets) ? state.mobileWallets : [];

  const nameById = useMemo(() => {
    const m = new Map();
    accounts.forEach((a) => m.set(a.id, a.name));
    wallets.forEach((w) => m.set(w.id, w.name));
    return m;
  }, [accounts, wallets]);

  const [expanded, setExpanded] = useState({});

  const rows = useMemo(() => {
    const list = [...transactions].filter((t) => t && (t.amount || t.amount === 0));
    // group transfers by transferId
    const byTransfer = new Map();
    const singles = [];

    for (const t of list) {
      if (t.transferId) {
        const arr = byTransfer.get(t.transferId) || [];
        arr.push(t);
        byTransfer.set(t.transferId, arr);
      } else {
        singles.push(t);
      }
    }

    const transferRows = Array.from(byTransfer.entries()).map(([transferId, arr]) => {
      const legs = [...arr].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
      const out = legs.find((x) => x.transferRole === "out") || legs.find((x) => (x.flowType || x.type) === "expense");
      const inn = legs.find((x) => x.transferRole === "in") || legs.find((x) => (x.flowType || x.type) === "income");

      const amt = Math.max(...legs.map((x) => Math.abs(toNumber(x.amount))));
      const date = legs[0]?.date || "";
      const note = legs.map((x) => x.note).find(Boolean) || "";
      const fromName = out ? (nameById.get(out.accountId) || "來源") : "來源";
      const toName = inn ? (nameById.get(inn.accountId) || "目的") : "目的";

      return {
        kind: "transfer",
        transferId,
        date,
        note,
        fromName,
        toName,
        amount: amt,
        legs,
      };
    });

    const singleRows = singles
      .map((t) => {
        const delta = getAssetDelta(t);
        if (!delta) return null; // only asset-impact items
        const { sign, value } = formatSignedCurrency(delta);
        const label =
          t.title ||
          t.category ||
          (t.flowType === "income" ? "收入" : "支出") ||
          "交易";
        return { kind: "tx", id: t.id, date: t.date, label, sign, value, delta };
      })
      .filter(Boolean);

    // Order by date desc
    const all = [
      ...transferRows.map((r) => ({ ...r, sortKey: r.date || "" })),
      ...singleRows.map((r) => ({ ...r, sortKey: r.date || "" })),
    ].sort((a, b) => String(b.sortKey).localeCompare(String(a.sortKey)));

    return all;
  }, [transactions, nameById]);

  const onDeleteTransfer = (transferId) => {
    const legs = transactions.filter((t) => t?.transferId === transferId);
    const msg = `確定刪除此轉帳？（會同時刪除 ${legs.length} 筆交易）`;
    if (!window.confirm(msg)) return;
    const res = safe?.transfer?.remove?.(transferId);
    if (!res?.ok) window.alert("刪除失敗：" + (res?.error || "unknown"));
  };

  const onEditTransfer = (transferId) => {
    // Minimal prompt-based editor (safe). You can replace with modal later.
    const amt = window.prompt("修改金額（留空不改）");
    const date = window.prompt("修改日期 YYYY-MM-DD（留空不改）");
    const note = window.prompt("修改備註（留空不改）");

    const patch = {};
    if (amt !== null && String(amt).trim() !== "") patch.amount = amt;
    if (date !== null && String(date).trim() !== "") patch.date = date;
    if (note !== null) patch.note = note;

    const res = safe?.transfer?.update?.(transferId, patch);
    if (!res?.ok) window.alert("修改失敗：" + (res?.error || "unknown"));
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      <h3 className="font-semibold mb-2">資產流水（只顯示會影響資產的交易）</h3>

      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">尚無資料</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {rows.map((r) => {
            if (r.kind === "transfer") {
              const isOpen = !!expanded[r.transferId];
              return (
                <li key={r.transferId} className="border-b py-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      className="flex-1 text-left"
                      onClick={() => setExpanded((s) => ({ ...s, [r.transferId]: !s[r.transferId] }))}
                    >
                      <span>
                        {safeText(r.date)}｜轉帳｜{r.fromName} → {r.toName}
                        {r.note ? `｜${r.note}` : ""}
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-600">${toNumber(r.amount).toLocaleString()} {isOpen ? "▾" : "▸"}</span>
                      <button className="text-xs text-blue-600" onClick={() => onEditTransfer(r.transferId)}>編輯</button>
                      <button className="text-xs text-red-600" onClick={() => onDeleteTransfer(r.transferId)}>刪除</button>
                    </div>
                  </div>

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
                <span>{safeText(r.date)}｜{r.label}</span>
                <span className={isNeg ? "text-red-500" : "text-green-600"}>
                  {r.sign}${toNumber(r.value).toLocaleString()}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
