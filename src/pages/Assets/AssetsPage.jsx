import AssetsSummary from "./AssetsSummary";
import AssetsList from "./AssetsList";
import AssetsLedger from "./AssetsLedger";

export default function AssetsPage() {
  return (
    <section className="space-y-6">
      <AssetsSummary />
      <AssetsList />
      <AssetsLedger />
    </section>
  );
}
