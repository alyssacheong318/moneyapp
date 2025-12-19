import { Routes, Route, Navigate } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";

/* Dashboard */
import DashboardPage from "./pages/Dashboard.jsx";

/* 分期 */
import InstallmentsPage from "./pages/Installments.jsx";
import AddInstallmentPage from "./pages/AddInstallment.jsx";
import EditInstallmentPage from "./pages/EditInstallment.jsx";

/* 信用卡 */
import CardsPage from "./pages/Cards.jsx";
import AddCardPage from "./pages/AddCard.jsx";
import EditCardPage from "./pages/EditCard.jsx";
import CardDetailPage from "./pages/CardDetailPage.jsx";
import CardsRedirect from "./pages/CardsRedirect.jsx";

/* 一般消費 */
import TransactionsPage from "./pages/Transactions.jsx";
import EditTransactionPage from "./pages/EditTransaction.jsx";

/* 帳單 */
import StatementsPage from "./pages/Statements.jsx";
import StatementDetailPage from "./pages/StatementDetail.jsx";

/* 統計 */
import StatisticsPage from "./pages/Statistics.jsx";

/* 資產 */
import AssetsPage from "./pages/Assets/AssetsPage.jsx";

/* 設定 */
import SettingsPage from "./pages/Settings.jsx";
import MobileWalletSettings from "./pages/settings/MobileWalletSettings.jsx";

export default function App() {
  return (
    <AppShell>
      <Routes>
        {/* 預設導向 Dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* 分期 */}
        <Route path="/installments" element={<InstallmentsPage />} />
        <Route path="/installments/add" element={<AddInstallmentPage />} />
        <Route path="/installments/:id/edit" element={<EditInstallmentPage />} />

        {/* 信用卡（⭐關鍵修正） */}
        <Route path="/cards" element={<CardsPage />}>
          {/* 進 /cards 時，自動導向第一張卡 */}
          <Route index element={<CardsRedirect />} />

          {/* 卡片明細 */}
          <Route path=":id" element={<CardDetailPage />} />

          {/* 編輯卡片 */}
          <Route path=":id/edit" element={<EditCardPage />} />

          {/* 舊路徑相容（直接顯示同一個明細頁） */}
          <Route path=":id/detail" element={<CardDetailPage />} />
        </Route>

        {/* 新增卡片 */}
        <Route path="/cards/add" element={<AddCardPage />} />

        {/* 一般消費 */}
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/transactions/:id/edit" element={<EditTransactionPage />} />

        {/* 帳單 */}
        <Route path="/statements" element={<StatementsPage />} />
        <Route
          path="/statements/:cardId/:period"
          element={<StatementDetailPage />}
        />

        {/* 統計 */}
        <Route path="/statistics" element={<StatisticsPage />} />

        {/* 資產 */}
        <Route path="/assets/*" element={<AssetsPage />} />

        {/* 設定 */}
        <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="/settings/mobile-wallets"
          element={<MobileWalletSettings />}
        />
      </Routes>
    </AppShell>
  );
}
