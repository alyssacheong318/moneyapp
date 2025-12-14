export function formatDate(date) {
  if (!date) return "";
  const d = typeof date === "number" ? new Date(date) : new Date(date);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function formatYearMonth(date) {
  const d = typeof date === "number" ? new Date(date) : new Date(date);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}
