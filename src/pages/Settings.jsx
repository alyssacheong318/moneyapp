import { Link } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";

export default function SettingsPage() {
  const { resetAll } = useStore();

  const handleReset = () => {
    if (!window.confirm("確定要清除全部資料嗎？此動作無法復原。")) return;
    resetAll();
  };

  return (
    <section className="space-y-5 px-4 pb-6 pt-4">
      <header>
        <h2 className="text-lg font-semibold tracking-tight">設定 Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          資料管理、支付方式與版本資訊。
        </p>
      </header>

      {/* 支付方式設定 */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold mb-2">支付方式</h3>

        <Link
          to="/settings/mobile-wallets"
          className="block rounded-2xl border px-4 py-3 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-white/5"
        >
          <div className="font-medium">行動支付設定</div>
          <div className="text-xs text-slate-500">
            設定 LINE Pay 可綁定的銀行帳戶與信用卡
          </div>
        </Link>
      </div>

      {/* 資料管理 */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold mb-2">資料管理</h3>

        <button
          onClick={handleReset}
          className="w-full rounded-2xl bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-500 active:scale-95"
        >
          清除全部資料（重置 App）
        </button>
      </div>

      {/* 版本資訊 */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm text-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-semibold mb-1">版本資訊</h3>
        <p className="text-slate-600 dark:text-slate-300">MoneyApp v11.7</p>
        <p className="text-slate-400 text-xs dark:text-slate-500 mt-1">
          建置時間：2025-12-08
        </p>
      </div>
    </section>
  );
}
