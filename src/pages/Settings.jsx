import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { exportBackup, importBackup } from "../utils/backup.js";

export default function SettingsPage() {
  const { state, resetAll, replaceState } = useStore();
  const fileInputRef = useRef(null);

  const [lastBackupAt, setLastBackupAt] = useState(
    localStorage.getItem("lastBackupAt")
  );

  /* ===== 匯出備份 ===== */
  const handleExport = () => {
    exportBackup(state);
    const now = new Date().toISOString();
    localStorage.setItem("lastBackupAt", now);
    setLastBackupAt(now);
  };

  /* ===== 匯入備份 ===== */
  const handleImport = async (file) => {
    if (!file) return;

    if (
      !window.confirm(
        "⚠️ 匯入備份會覆蓋目前所有資料，且無法復原，確定要繼續嗎？"
      )
    ) {
      return;
    }

    try {
      const newState = await importBackup(file);

      // 1️⃣ 直接覆蓋 store
      replaceState(newState);

      alert("✅ 備份已成功還原，App 將重新載入");
      window.location.reload();
    } catch (err) {
      alert("❌ 備份檔案讀取失敗：" + err.message);
    }
  };

  /* ===== 清除全部資料（最終正確版） ===== */
  const handleReset = () => {
    if (!window.confirm("確定要清除全部資料嗎？此動作無法復原。")) return;

    try {
      // 1️⃣ 清除 store 本身
      resetAll();

      // 2️⃣ 清除 usePersistentStore 使用的 localStorage（關鍵）
      Object.keys(localStorage).forEach((key) => {
        if (
          key.startsWith("moneyapp") ||
          key.startsWith("store") ||
          key === "lastBackupAt"
        ) {
          localStorage.removeItem(key);
        }
      });

      // 3️⃣ 強制 reload，避免舊 state hydrate 回來
      window.location.href = "/";
    } catch (err) {
      alert("❌ 清除資料失敗：" + err.message);
    }
  };

  return (
    <section className="space-y-5 px-4 pb-6 pt-4">
      <header>
        <h2 className="text-lg font-semibold tracking-tight">設定 Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          資料管理、支付方式與版本資訊。
        </p>
      </header>

      {/* ===== 支付方式設定 ===== */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="mb-2 text-sm font-semibold">支付方式</h3>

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

      {/* ===== 資料備份 ===== */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="mb-2 text-sm font-semibold">資料備份</h3>

        <button
          onClick={handleExport}
          className="w-full rounded-2xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-500 active:scale-95"
        >
          匯出備份（JSON）
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="mt-2 w-full rounded-2xl border px-4 py-2 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-white/5"
        >
          匯入備份
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => handleImport(e.target.files?.[0])}
        />

        {lastBackupAt && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            上次備份時間：
            {new Date(lastBackupAt).toLocaleString("zh-TW")}
          </p>
        )}
      </div>

      {/* ===== 資料管理 ===== */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="mb-2 text-sm font-semibold">資料管理</h3>

        <button
          onClick={handleReset}
          className="w-full rounded-2xl bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-500 active:scale-95"
        >
          清除全部資料（重置 App）
        </button>
      </div>

      {/* ===== 版本資訊 ===== */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="mb-1 text-sm font-semibold">版本資訊</h3>
        <p className="text-slate-600 dark:text-slate-300">MoneyApp v11.7</p>
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          建置時間：2025-12-08
        </p>
      </div>
    </section>
  );
}
