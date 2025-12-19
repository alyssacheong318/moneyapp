// src/utils/format.js

export function formatCurrency(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("zh-TW", {
    style: "currency",
    currency: "TWD",
    minimumFractionDigits: 0,
  });
}
