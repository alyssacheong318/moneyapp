import { getAssetDelta, formatSignedCurrency } from "../utils/assetAccounting.js";
import {
  getPaymentTag,
  getAssetAccountName
} from "../utils/assetDisplay.js";

export default function AssetFlowRow({ tx, accounts, mobileWallets }) {
  const delta = getAssetDelta(tx);
  const { sign, value } = formatSignedCurrency(delta);
  const isNeg = sign === "-";

  const accountName = getAssetAccountName(tx, accounts, mobileWallets);

  return (
    <div className="flex items-center justify-between">
      {/* 左側：日期＋名稱＋帳戶 */}
      <div className="min-w-0">
        <div className="text-xs text-slate-500">
          {tx.date || ""}
        </div>

        <div className="flex items-center gap-1 min-w-0">
          <div className="truncate">
            {tx.title || tx.note || "(未命名)"}
            {accountName && (
              <span className="ml-1 text-xs text-slate-500">
                ｜{accountName}
              </span>
            )}
          </div>

          <span
            className="text-slate-400 cursor-help shrink-0"
            title={getPaymentTag(tx, accounts, mobileWallets)}
          >
            ℹ️
          </span>
        </div>
      </div>

      {/* 右側：金額 */}
      <div
        className={
          isNeg
            ? "tabular-nums text-red-600"
            : "tabular-nums text-green-700"
        }
      >
        {sign}
        {Number(value || 0).toLocaleString("zh-TW")}
      </div>
    </div>
  );
}
