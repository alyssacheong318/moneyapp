import { useMemo } from "react";
import { useStore, ACCOUNT_TYPES } from "../../hooks/usePersistentStore.jsx";

/**
 * v24: 圖表元件先做「可擴充的摘要」
 * - 不引入 chart library（避免 build 受影響）
 * - 後續你要加 Recharts / Chart.js 時，直接替換這個檔案即可
 */
export default function AssetsChart() {
  const { accounts } = useStore();

  const rows = useMemo(() => {
    const list = Array.isArray(accounts) ? accounts : [];
    const byType = list.reduce((acc, a) => {
      const t = a.type || "other";
      acc[t] = (acc[t] || 0) + (Number(a.balance) || 0);
      return acc;
    }, {});
    return Object.entries(byType).map(([t, v]) => ({
      type: t,
      label: ACCOUNT_TYPES.find((x) => x.value === t)?.label || t,
      value: v,
    }));
  }, [accounts]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <h3 className="text-sm font-semibold">資產分佈（摘要）</h3>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        先用表格摘要代替圖表，確保專案穩定；之後要上圖表再替換此元件。
      </p>

      <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">類型</th>
              <th className="px-3 py-2 text-right font-semibold">金額</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400" colSpan={2}>
                  尚無資料
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.type} className="border-t border-slate-200 dark:border-slate-700">
                  <td className="px-3 py-2">{r.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    ${(Number(r.value) || 0).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
