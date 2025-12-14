import ThemeToggle from "./ThemeToggle";
import { NavLink } from "react-router-dom";
import { useTheme } from "../hooks/useTheme.jsx";

const tabs = [
  { to: "/dashboard", label: "總覽" },
  { to: "/installments", label: "分期" },
  { to: "/transactions", label: "消費" },
  { to: "/cards", label: "卡片" },
  { to: "/assets", label: "資產" },
  { to: "/statistics", label: "統計" },
  { to: "/settings", label: "設定" },
];

export default function AppShell({ children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <div className="mx-auto flex max-w-3xl flex-col px-4 pb-6 pt-3 sm:px-5">
        {/* Header */}
        <header className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">
              記帳 APP
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              記帳、分期、帳單、資產一站管理。
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? "淺色" : "深色"}
          </button>
        <ThemeToggle />
      </header>

        {/* Tabs */}
        <nav className="mb-3">
          <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs dark:bg-slate-900/70">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  [
                    "px-3 py-2 rounded-full transition",
                    isActive
                      ? "bg-white text-primary-600 shadow-sm dark:bg-slate-800 dark:text-primary-300"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
                  ].join(" ")
                }
              >
                {t.label}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
