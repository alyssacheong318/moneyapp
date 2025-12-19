
import { Routes, Route } from "react-router-dom";
import AssetsSummary from "./AssetsSummary";
import AssetsList from "./AssetsList";
import AssetsLedger from "./AssetsLedger";
import AssetsTransferPanel from "./AssetsTransferPanel";
import AssetsAccountDetail from "./AssetsAccountDetail";

function AssetsHome() {
  return (
    <section className="space-y-6">
      <AssetsSummary />
      <AssetsTransferPanel />
      <AssetsList />
      <AssetsLedger />
    </section>
  );
}

export default function AssetsPage() {
  return (
    <Routes>
      <Route index element={<AssetsHome />} />
      <Route path=":id" element={<AssetsAccountDetail />} />
    </Routes>
  );
}
