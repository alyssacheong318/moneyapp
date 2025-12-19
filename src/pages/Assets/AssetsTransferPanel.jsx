
import { useMemo, useState } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";

export default function AssetsTransferPanel() {
  const { state, safe } = useStore();
  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const mobileWallets = Array.isArray(state?.mobileWallets) ? state.mobileWallets : [];

  const all = useMemo(() => {
    const a = accounts.map((x) => ({ ...x, __kind: "acc" }));
    const w = mobileWallets.map((x) => ({ ...x, __kind: "wallet" }));
    return [...a, ...w];
  }, [accounts, mobileWallets]);

  const [fromId, setFromId] = useState(all[0]?.id || "");
  const [toId, setToId] = useState(all[1]?.id || "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  const onSubmit = () => {
    const res = safe?.transfer?.create?.({ fromAccountId: fromId, toAccountId: toId, amount, date, note });
    if (!res?.ok) return window.alert("轉帳失敗：" + (res?.error || "unknown"));
    setAmount("");
    setNote("");
    window.alert("已建立轉帳");
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow space-y-3">
      <div className="font-semibold">轉帳</div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
        <select className="border px-2 py-1 rounded" value={fromId} onChange={(e) => setFromId(e.target.value)}>
          {all.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>

        <select className="border px-2 py-1 rounded" value={toId} onChange={(e) => setToId(e.target.value)}>
          {all.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>

        <input className="border px-2 py-1 rounded" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="金額" />

        <input className="border px-2 py-1 rounded" type="date" value={date} onChange={(e) => setDate(e.target.value)} />

        <input className="border px-2 py-1 rounded" value={note} onChange={(e) => setNote(e.target.value)} placeholder="備註(可選)" />
      </div>

      <button className="bg-slate-900 text-white px-3 py-1 rounded" onClick={onSubmit}>
        建立轉帳
      </button>

      <p className="text-xs text-gray-500">
        轉帳會建立「轉出/轉入」兩筆交易，並以 transferId 綁定，支援成對修改/刪除與展開顯示。
      </p>
    </div>
  );
}
