import { useMemo } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v || "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export default function AssetsSummary() {
  const { state } = useStore();
  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const mobileWallets = Array.isArray(state?.mobileWallets) ? state.mobileWallets : [];

  const { total, count } = useMemo(() => {
    const all = [
      ...accounts.filter(a => a?.includeInNetWorth !== false),
      ...mobileWallets.filter(w => w?.includeInNetWorth !== false),
    ];
    return {
      total: all.reduce((s, a) => s + toNumber(a.balance), 0),
      count: all.length,
    };
  }, [accounts, mobileWallets]);

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      <h2 className="text-lg font-semibold">資產總覽</h2>
      <p className="text-2xl font-bold">${total.toLocaleString()}</p>
      <p className="text-sm text-gray-500">共 {count} 個帳戶（含行動支付）</p>
    </div>
  );
}
