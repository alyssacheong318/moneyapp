// src/utils/assetDisplay.js

export function getPaymentTag(tx, accounts = [], wallets = []) {
  if (!tx) return "";

  if (tx.transferType === "cc_payment") return "銀行 → 信用卡";

  if (tx.paymentType === "cash") return "現金";

  if (tx.paymentType === "mobile") {
    const w = wallets.find(w => w.id === tx.walletId);
    return `行動支付｜${w?.name || "錢包"}`;
  }

  const accountId = tx.accountId || tx.fromAccountId || tx.toAccountId;
  if (accountId) {
    const a = accounts.find(a => a.id === accountId);
    if (a) return `銀行｜${a.name}`;
  }

  return "";
}

export function getAssetAccountName(tx, accounts = [], wallets = []) {
  if (!tx) return "";

  // 行動支付
  if (tx.paymentType === "mobile") {
    const w = wallets.find(w => w.id === tx.walletId);
    return w?.name || "行動支付";
  }

  // 一般帳戶 / 信用卡繳款
  const accountId = tx.accountId || tx.fromAccountId || tx.toAccountId;
  if (accountId) {
    const a = accounts.find(a => a.id === accountId);
    return a?.name || "";
  }

  return "";
}
