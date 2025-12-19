import { isRealExpense, isExpenseForCategoryStats } from "@/utils/txPredicate.js";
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

  const { assetsTotal, assetsCount } = useMemo(() => {
    const all = [
      ...accounts.filter((a) => a?.includeInNetWorth !== false),
      ...mobileWallets.filter((w) => w?.includeInNetWorth !== false),
    ];
    return {
      assetsTotal: all.reduce((s, a) => s + toNumber(a.balance), 0),
      assetsCount: all.length,
    };
  }, [accounts, mobileWallets]);

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      <h2 className="text-base font-semibold">資產總覽</h2>

      <div className="mt-3 grid gap-3 md:grid-cols-1">
        <div className="rounded-2xl border border-slate-100 p-3">
          <div className="text-xs text-slate-500">資產總額</div>
          <div className="mt-1 text-2xl font-bold">${assetsTotal.toLocaleString()}</div>
          <div className="mt-1 text-xs text-slate-500">
            共 {assetsCount} 個帳戶（含行動支付）
          </div>
        </div>
      </div>
    </div>
  );
}
