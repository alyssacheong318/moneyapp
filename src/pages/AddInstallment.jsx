import InstallmentForm from "../components/InstallmentForm.jsx";

export default function AddInstallmentPage() {
  return (
    <section className="px-4 pb-6 pt-4">
      <header className="mb-3 space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">新增分期</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          設定分期期數、金額與起訖日期，系統會自動計算每月應繳金額，並反映在統計與帳單頁。
        </p>
      </header>
      <InstallmentForm />
    </section>
  );
}
