import { useMemo } from "react";
import { useStore } from "../../hooks/usePersistentStore.jsx";

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v || "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export default function AssetsLedger() {
  const { state } = useStore();
  const transactions = Array.isArray(state?.transactions) ? state.transactions : [];

  const rows = useMemo(() => {
    return [...transactions]
      .filter(t => t && (t.amount || t.amount === 0))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }, [transactions]);

  return (
    <div className="rounded-2xl bg-white p-4 shadow">
      <h3 className="font-semibold mb-2">資產流水帳</h3>
      {rows.length === 0 ? (
        <p className="text-gray-500 text-sm">尚無交易紀錄</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {rows.map((t) => (
            <li key={t.id} className="flex justify-between border-b py-1">
              <span>{t.date}｜{t.category || t.type || "交易"}</span>
              <span className={t.type === "expense" ? "text-red-500" : "text-green-600"}>
                {t.type === "expense" ? "-" : "+"}${toNumber(t.amount).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
