const GIST_FILENAME = "credit-pwa-data.json";

export async function uploadToGist(state, token, gistId) {
  const body = {
    description: "Credit-PWA backup",
    public: false,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(state, null, 2),
      },
    },
  };

  const url = gistId
    ? `https://api.github.com/gists/${gistId}`
    : "https://api.github.com/gists";

  const res = await fetch(url, {
    method: gistId ? "PATCH" : "POST",
    headers: {
      Authorization: `token ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error("GitHub Gist API 錯誤：" + res.status);

  const data = await res.json();
  return data.id;
}

export async function downloadFromGist(token, gistId) {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    headers: { Authorization: `token ${token}` },
  });

  if (!res.ok) throw new Error("GitHub Gist API 錯誤：" + res.status);

  const data = await res.json();
  const file = data.files[GIST_FILENAME];
  if (!file) throw new Error("找不到備份檔案。");

  return JSON.parse(file.content);
}
