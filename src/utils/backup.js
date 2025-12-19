export function exportBackup(state) {
  const payload = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    state,
  };

  const blob = new Blob(
    [JSON.stringify(payload, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `moneyapp-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);

  if (!parsed || parsed.version !== "1.0" || !parsed.state) {
    throw new Error("不支援的備份檔案格式");
  }

  return parsed.state;
}
