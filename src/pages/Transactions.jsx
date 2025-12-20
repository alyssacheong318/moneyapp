// v17 - 收入＋支出＋帳戶扣款 完整版 Transactions.jsx
import { useState, useMemo, useEffect } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { useNavigate } from "react-router-dom";
import { getInstallmentMonthlyAmount } from "../utils/installment.js";
import { isExpense, isIncome } from "../utils/txPredicate.js";

const PAYMENT_LABEL = {
  cash: "現金",
  mobile: "行動支付",
  credit: "信用卡",
};

const FLOW_LABEL = {
  expense: "支出",
  income: "收入",
};

function formatCurrency(n) {
  const v = Number(n) || 0;
  return v.toLocaleString("zh-TW");
}

export default function TransactionsPage() {
  const { state, addTransaction, deleteTransaction, addInstallment } = useStore();
  const navigate = useNavigate();

  const cards = Array.isArray(state.cards) ? state.cards : [];
  const transactions = Array.isArray(state.transactions) ? state.transactions : [];
  const accounts = Array.isArray(state.accounts) ? state.accounts : [];
  const mobileWallets = Array.isArray(state.mobileWallets) ? state.mobileWallets : [];

  // ------------------------
  // ▼ 新增交易表單狀態
  // ------------------------
  const [flowType, setFlowType] = useState("expense"); // expense | income | transfer
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [paymentType, setPaymentType] = useState("cash"); // cash | mobile | credit
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [cardId, setCardId] = useState("");
  const [accountId, setAccountId] = useState(""); // 來源 / 入帳帳戶
  const [mobileWalletId, setMobileWalletId] = useState(""); // 行動支付工具
  const [mobileSourceKey, setMobileSourceKey] = useState(""); // 行動支付來源（acc:帳戶 / card:信用卡）

  // 分期相關
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState("3");

  // 篩選
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortKey, setSortKey] = useState("date_desc");
  const [search, setSearch] = useState("");

  const handleDelete = (id) => {
    if (!window.confirm("確認要刪除這筆紀錄嗎？")) return;
    deleteTransaction(id);
  };

  // ------------------------
  // ▼ 分期預覽
  // ------------------------
  const previewInstallment = useMemo(() => {
    if (flowType !== "expense") return null;
    if (!isInstallment) return null;
    if (paymentType !== "credit") return null;

    const total = Number(amount) || 0;
    const m = Number(installmentMonths) || 0;
    if (!total || !m) return null;

    const { first, base } = getInstallmentMonthlyAmount({
      totalAmount: total,
      months: m,
    });

    return { first, base, total, months: m };
  }, [flowType, isInstallment, paymentType, amount, installmentMonths]);

  // ------------------------
  // ▼ 過濾與排序（舊交易）
  // ------------------------
  const filteredTransactions = useMemo(() => {
    // Exclude transfers and credit-card payments from the "消費" list to avoid double counting.
    let list = [...transactions].filter((tx) => {
      if ((tx.flowType || tx.type) === "transfer") return false;
      if (tx?.transferType === "cc_payment") return false;
      if (String(tx?.category || "").trim() === "信用卡繳款") return false;
      return true;
    });

    if (filterType !== "all") {
      list = list.filter((tx) => tx.paymentType === filterType);
    }
    if (filterCategory !== "all") {
      list = list.filter((tx) => tx.category === filterCategory);
    }
    if (search.trim()) {
      const kw = search.trim().toLowerCase();
      list = list.filter((tx) => {
        return (
          tx.title?.toLowerCase().includes(kw) ||
          tx.note?.toLowerCase().includes(kw) ||
          tx.category?.toLowerCase().includes(kw)
        );
      });
    }

    list.sort((a, b) => {
      const aDate = a.date || "";
      const bDate = b.date || "";
      const aAmount = Number(a.amount) || 0;
      const bAmount = Number(b.amount) || 0;

      switch (sortKey) {
        case "date_asc":
          return aDate.localeCompare(bDate);
        case "amount_desc":
          return bAmount - aAmount;
        case "amount_asc":
          return aAmount - bAmount;
        case "date_desc":
        default:
          return bDate.localeCompare(aDate);
      }
    });

    return list;
  }, [transactions, filterType, filterCategory, sortKey, search]);

  const incomeTotal = useMemo(() => {
    return filteredTransactions
      .filter((tx) => isIncome(tx))
      .reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);
  }, [filteredTransactions]);

  const expenseTotal = useMemo(() => {
    return filteredTransactions
      .filter((tx) => isExpense(tx))
      .reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);
  }, [filteredTransactions]);

  const netTotal = useMemo(() => incomeTotal - expenseTotal, [incomeTotal, expenseTotal]);

  const uniqueCategories = useMemo(() => {
    const set = new Set();
    transactions.forEach((tx) => {
      if (!tx.category) return;
      if (tx?.transferType === "cc_payment") return;
      if (String(tx.category).trim() === "信用卡繳款") return;
      set.add(tx.category);
    });
    return Array.from(set);
  }, [transactions]);

  // ------------------------
  // ▼ 可選帳戶（依情境）
  // ------------------------
  const expenseSourceAccounts = useMemo(() => accounts, [accounts]);
  const incomeTargetAccounts = useMemo(() => accounts.filter((a) => a.type !== "credit"), [accounts]);
  const creditCards = useMemo(() => cards.filter((c) => c.type === "credit" || !c.type), [cards]);

  const mobileWalletSourceOptions = useMemo(() => {
    if (!mobileWalletId) return [];
    const wallet = mobileWallets.find((w) => w.id === mobileWalletId);
    if (!wallet) return [];

    const opts = [];
    const linkedAccountIds = Array.isArray(wallet.linkedAccountIds) ? wallet.linkedAccountIds : [];
    const linkedCardIds = Array.isArray(wallet.linkedCardIds) ? wallet.linkedCardIds : [];

    linkedAccountIds.forEach((id) => {
      const acc = accounts.find((a) => a.id === id);
      if (acc) {
        opts.push({
          key: `acc:${acc.id}`,
          label: `🏦${acc.name || "未命名帳戶"}（銀行）`,
        });
      }
    });

    linkedCardIds.forEach((id) => {
      const card = cards.find((c) => c.id === id);
      if (card) {
        const bank = card.bankName ? `${card.bankName}·` : "";
        opts.push({
          key: `card:${card.id}`,
          label: `💳${bank}${card.name || "未命名卡片"}（信用卡）`,
        });
      }
    });

    opts.sort((a, b) => {
      const aIsCard = a.key.startsWith("card:");
      const bIsCard = b.key.startsWith("card:");
      if (aIsCard !== bIsCard) return aIsCard ? 1 : -1;
      return a.label.localeCompare(b.label, "zh-Hant");
    });

    return opts;
  }, [mobileWalletId, mobileWallets, accounts, cards]);

  useEffect(() => {
    if (
      paymentType === "mobile" &&
      mobileWalletId &&
      mobileWalletSourceOptions.length === 1 &&
      !mobileSourceKey
    ) {
      setMobileSourceKey(mobileWalletSourceOptions[0].key);
    }
  }, [paymentType, mobileWalletId, mobileWalletSourceOptions, mobileSourceKey]);

  const paymentLabel = (type) => PAYMENT_LABEL[type] || type;

  // ⭐ 通用 Badge
  const toneClass = {
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-700/40 dark:text-slate-200",
    indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-700/30 dark:text-indigo-200",
    emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-700/30 dark:text-emerald-200",
    teal: "bg-teal-100 text-teal-700 dark:bg-teal-700/30 dark:text-teal-200",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-700/30 dark:text-amber-200",
  };

  const Badge = ({ children, tone = "slate" }) => {
    return (
      <span
        className={`inline-flex items-center rounded-full px-2 py-[2px] text-[10px] font-medium ${toneClass[tone] || toneClass.slate}`}
      >
        {children}
      </span>
    );
  };

  const BadgeButton = ({ children, tone = "slate", onClick, title }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`inline-flex items-center rounded-full px-2 py-[2px] text-[10px] font-medium ${toneClass[tone] || toneClass.slate} hover:underline active:opacity-80`}
      >
        {children}
      </button>
    );
  };

  // ⭐ 支付方式 Badge（保留你原本的）
  const renderPaymentBadge = (tx) => {
    if (tx.paymentType === "mobile") {
      if (tx.mobileSourceKey?.startsWith("acc:")) return <Badge tone="emerald">LINE Pay（銀行）</Badge>;
      if (tx.mobileSourceKey?.startsWith("card:")) return <Badge tone="teal">LINE Pay（信用卡）</Badge>;
      return <Badge tone="amber">LINE Pay（未綁定）</Badge>;
    }
    if (tx.paymentType === "credit") return <Badge tone="indigo">信用卡</Badge>;
    if (tx.paymentType === "cash") {
      const acc = tx.accountId ? accounts.find((a) => a.id === tx.accountId) : null;
      if (acc) {
        const isBank = (acc.type || "").toLowerCase() === "bank";
        return <Badge tone={isBank ? "emerald" : "slate"}>{isBank ? `銀行｜${acc.name}` : `現金｜${acc.name}`}</Badge>;
      }
      return <Badge tone="slate">現金</Badge>;
    }
    return <Badge tone="slate">{paymentLabel(tx.paymentType)}</Badge>;
  };

  // ✅ 帳戶 Badge：可點擊 → /assets?openAccountId=xxx（只對 assets 頁存在的 id 啟用）
  const renderAccountBadge = (tx) => {
    const assetIds = new Set([
      ...accounts.map((a) => a.id),
      ...mobileWallets.map((w) => w.id),
    ]);

    const goAssets = (id) => {
      if (!id) return;
      navigate(`/assets?openAccountId=${encodeURIComponent(id)}`);
    };

    // 收入：入帳帳戶
    if (tx.flowType === "income") {
      const acc = tx.accountId ? accounts.find((a) => a.id === tx.accountId) : null;
      if (!acc?.name) return null;

      const label = `入帳｜${acc.name}`;
      const clickable = assetIds.has(acc.id);

      return clickable ? (
        <BadgeButton tone="emerald" onClick={() => goAssets(acc.id)} title="前往資產頁並展開帳戶">
          {label}
        </BadgeButton>
      ) : (
        <Badge tone="emerald">{label}</Badge>
      );
    }

    // 支出：行動支付（錢包本身在資產頁一定存在；若不存在就退回）
    if (tx.paymentType === "mobile") {
      const w = tx.mobileWalletId ? mobileWallets.find((x) => x.id === tx.mobileWalletId) : null;
      const walletName = w?.name || "行動支付";

      // 優先：點錢包（資產頁有 wallet）
      if (w?.id && assetIds.has(w.id)) {
        // 顯示來源更清楚，但點擊仍開錢包
        if (tx.mobileSourceKey?.startsWith("acc:")) {
          const id = tx.mobileSourceKey.split(":")[1];
          const acc = accounts.find((a) => a.id === id);
          const label = `${walletName}｜${acc?.name || "銀行帳戶"}`;
          return (
            <BadgeButton tone="teal" onClick={() => goAssets(w.id)} title="前往資產頁並展開行動支付錢包">
              {label}
            </BadgeButton>
          );
        }
        if (tx.mobileSourceKey?.startsWith("card:")) {
          const id = tx.mobileSourceKey.split(":")[1];
          const card = cards.find((c) => c.id === id);
          const bank = card?.bankName ? `${card.bankName}·` : "";
          const label = `${walletName}｜${bank}${card?.name || "信用卡"}`;
          return (
            <BadgeButton tone="teal" onClick={() => goAssets(w.id)} title="前往資產頁並展開行動支付錢包">
              {label}
            </BadgeButton>
          );
        }

        return (
          <BadgeButton tone="teal" onClick={() => goAssets(w.id)} title="前往資產頁並展開行動支付錢包">
            {walletName}
          </BadgeButton>
        );
      }

      // 找不到錢包就退回純顯示
      return <Badge tone="teal">{walletName}</Badge>;
    }

    // 支出：信用卡（注意：資產頁未必有 cardId，故只顯示，不強制可點）
    if (tx.paymentType === "credit") {
      const card = tx.cardId ? cards.find((c) => c.id === tx.cardId) : null;
      if (!card) return <Badge tone="indigo">信用卡｜未指定</Badge>;
      const bank = card.bankName ? `${card.bankName}·` : "";
      const label = `卡片｜${bank}${card.name || "未命名"}`;

      // 只有在 assets 裡真的存在同 id 才可點（避免跳過去展不開）
      const clickable = card?.id && assetIds.has(card.id);
      return clickable ? (
        <BadgeButton tone="indigo" onClick={() => goAssets(card.id)} title="前往資產頁並展開帳戶">
          {label}
        </BadgeButton>
      ) : (
        <Badge tone="indigo">{label}</Badge>
      );
    }

    // 支出：現金/銀行（accountId）
    const acc = tx.accountId ? accounts.find((a) => a.id === tx.accountId) : null;
    if (acc?.name) {
      const isBank = (acc.type || "").toLowerCase() === "bank";
      const label = `帳戶｜${acc.name}`;
      const clickable = assetIds.has(acc.id);

      return clickable ? (
        <BadgeButton
          tone={isBank ? "emerald" : "slate"}
          onClick={() => goAssets(acc.id)}
          title="前往資產頁並展開帳戶"
        >
          {label}
        </BadgeButton>
      ) : (
        <Badge tone={isBank ? "emerald" : "slate"}>{label}</Badge>
      );
    }

    return null;
  };

  const flowBadge = (tx) =>
    tx.flowType === "income" ? (
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">
        收入
      </span>
    ) : (
      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] text-rose-700 dark:bg-rose-900/40 dark:text-rose-200">
        支出
      </span>
    );

  // ------------------------
  // ▼ 送出交易
  // ------------------------
  const handleSubmit = (e) => {
    e.preventDefault();

    const amt = Number(amount) || 0;
    if (!amt) return window.alert("請輸入金額");
    if (!date) return window.alert("請選擇日期");

    let finalPaymentType = paymentType;
    let finalCardId = cardId || "";
    let finalAccountId = accountId || "";
    let finalMobileWalletId = mobileWalletId || "";
    let finalMobileSourceKey = mobileSourceKey || "";

    // 行動支付：依綁定來源判斷實際付款類型（銀行帳戶 / 信用卡）
    if (paymentType === "mobile" && flowType === "expense") {
      if (!mobileWalletId) return window.alert("請選擇行動支付工具");
      if (!mobileSourceKey) return window.alert("請選擇行動支付來源帳戶或信用卡");

      const [kind, id] = mobileSourceKey.split(":");
      if (kind === "card") {
        finalPaymentType = "credit";
        finalCardId = id;
        finalAccountId = "";
      } else if (kind === "acc") {
        finalPaymentType = "mobile";
        finalAccountId = id;
        finalCardId = "";
      }
    }

    // 支出不可讓帳戶變負數（信用卡除外）
    if (flowType === "expense" && finalPaymentType !== "credit") {
      const acc = accounts.find((a) => a.id === finalAccountId);
      const current = Number(acc?.balance) || 0;
      if (current - amt < 0) return window.alert("帳戶餘額不足，無法新增這筆支出。");
    }

    const baseTx = {
      title,
      amount: amt,
      date,
      paymentType: finalPaymentType,
      category,
      note,
      cardId: finalCardId || undefined,
      accountId: finalAccountId || undefined,
      mobileWalletId: finalMobileWalletId || undefined,
      mobileSourceKey: finalMobileSourceKey || undefined,
      flowType,
    };

    // 分期：只在支出 + 信用卡時建立
    if (flowType === "expense" && finalPaymentType === "credit" && isInstallment) {
      const m = Number(installmentMonths) || 0;
      if (!m) return window.alert("請設定分期期數");
      addInstallment({
        id: crypto.randomUUID(),
        title: title || "信用卡分期",
        cardId: finalCardId,
        totalAmount: amt,
        months: m,
        startDate: date,
        startBillingMonth: date ? new Date(date).toISOString().slice(0, 7) : null,
      });
    } else {
      addTransaction(baseTx);
    }

    window.alert("已新增紀錄");
    setTitle("");
    setAmount("");
    setDate("");
    setCategory("");
    setNote("");
    setMobileWalletId("");
    setMobileSourceKey("");
    setIsInstallment(false);
    setInstallmentMonths("3");
  };

  return (
    <section className="space-y-4">
      <header className="pt-2">
        <h2 className="text-lg font-semibold tracking-tight">消費與收入紀錄</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          記錄一般消費、信用卡分期與收入，並可依支付方式、分類與關鍵字快速查詢。
        </p>
      </header>

      {/* 新增交易表單 */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <form className="space-y-3" onSubmit={handleSubmit}>
          {/* 收入 / 支出切換 */}
          <div className="flex gap-2">
            {["expense", "income"].map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => {
                  setFlowType(ft);
                  if (ft === "income") {
                    setPaymentType("cash");
                    setIsInstallment(false);
                  }
                }}
                className={`flex-1 rounded-2xl border px-2 py-1.5 text-xs font-medium ${
                  flowType === ft
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-900/40 dark:text-emerald-100"
                    : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {FLOW_LABEL[ft]}
              </button>
            ))}
          </div>

          {/* 標題 & 金額 */}
          <div className="grid gap-3 sm:grid-cols-[2fr,1fr]">
            <div>
              <label className="mb-1 block text-xs font-semibold">名稱</label>
              <input
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：午餐・薪水・退稅"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">金額</label>
              <input
                type="number"
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          {/* 日期 */}
<div className="w-full overflow-hidden">
  <label className="mb-1 block text-xs font-semibold">日期</label>
  <input
    type="date"
    className="
      block
      w-full
      max-w-full
      appearance-none
      rounded-2xl
      border
      border-slate-300
      bg-slate-50
      px-3
      py-2
      text-sm
      outline-none
      dark:border-slate-600
      dark:bg-slate-900/60
    "
    value={date}
    onChange={(e) => setDate(e.target.value)}
  />
</div>


          {/* 支付方式（只在支出時顯示） */}
          {flowType === "expense" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">支付方式</label>
                <div className="flex gap-2">
                  {["cash", "mobile", "credit"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setPaymentType(type);
                        if (type !== "credit") setIsInstallment(false);
                        setMobileWalletId("");
                        setMobileSourceKey("");
                      }}
                      className={`flex-1 rounded-2xl border px-2 py-1.5 text-xs font-medium ${
                        paymentType === type
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-900/40 dark:text-indigo-100"
                          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                      }`}
                    >
                      {paymentLabel(type)}
                    </button>
                  ))}
                </div>
              </div>

              {/* 支付帳戶 / 來源 */}
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {paymentType === "credit"
                    ? "信用卡"
                    : paymentType === "mobile"
                    ? "行動支付 & 來源"
                    : "來源帳戶"}
                </label>

                {paymentType === "credit" && (
                  <select
                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                    value={cardId}
                    onChange={(e) => setCardId(e.target.value)}
                  >
                    <option value="">請選擇信用卡</option>
                    {creditCards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}

                {paymentType === "mobile" && (
                  <div className="space-y-2">
                    <select
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                      value={mobileWalletId}
                      onChange={(e) => {
                        setMobileWalletId(e.target.value);
                        setMobileSourceKey("");
                      }}
                    >
                      <option value="">請選擇行動支付工具</option>
                      {mobileWallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>

                    <select
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                      value={mobileSourceKey}
                      onChange={(e) => setMobileSourceKey(e.target.value)}
                      disabled={!mobileWalletId || mobileWalletSourceOptions.length === 0}
                    >
                      <option value="">
                        {mobileWalletId ? "請選擇來源帳戶 / 信用卡" : "請先選擇行動支付工具"}
                      </option>
                      {mobileWalletSourceOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {mobileWalletId && mobileWalletSourceOptions.length === 0 && (
                      <div className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                        此行動支付尚未綁定任何帳戶或信用卡，請先至「設定 → 行動支付設定」進行設定。
                      </div>
                    )}
                  </div>
                )}

                {paymentType !== "credit" && paymentType !== "mobile" && (
                  <select
                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                  >
                    <option value="">請選擇帳戶</option>
                    {expenseSourceAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* 分期設定（信用卡支出時才顯示） */}
              <div>
                <label className="mb-1 block text-xs font-semibold">分期</label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={isInstallment}
                      onChange={(e) => setIsInstallment(e.target.checked)}
                      disabled={paymentType !== "credit"}
                    />
                    啟用分期
                  </label>
                  {isInstallment && (
                    <select
                      className="rounded-2xl border border-slate-300 bg-slate-50 px-2 py-1 text-xs outline-none dark:border-slate-600 dark:bg-slate-900/60"
                      value={installmentMonths}
                      onChange={(e) => setInstallmentMonths(e.target.value)}
                    >
                      {[3, 6, 12, 18, 24].map((m) => (
                        <option key={m} value={m}>
                          {m} 期
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {previewInstallment && (
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    首期約 {formatCurrency(previewInstallment.first)} 元，其餘每期{" "}
                    {formatCurrency(previewInstallment.base)} 元，共 {previewInstallment.months} 期。
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 收入的入帳帳戶 */}
          {flowType === "income" && (
            <div>
              <label className="mb-1 block text-xs font-semibold">入帳帳戶</label>
              <select
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                <option value="">請選擇帳戶</option>
                {incomeTargetAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 分類 & 備註 */}
          <div className="grid gap-3 sm:grid-cols-[1fr,2fr]">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {flowType === "income" ? "收入類別" : "支出分類"}
              </label>
              <input
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-900/60"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={flowType === "income" ? "薪資 / 獎金 / 利息 ..." : "餐飲 / 交通 / 網購 ..."}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">備註</label>
              <textarea
                className="h-16 w-full resize-none rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-600 dark:bg-slate-900/60"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="可補充說明，例：活動、對象、備註等"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 active:scale-95"
            >
              新增紀錄
            </button>
          </div>
        </form>
      </div>

      {/* 篩選與列表 */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1">
            <input
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none dark:border-slate-600 dark:bg-slate-900/60"
              placeholder="搜尋名稱 / 備註 / 分類..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500">支付：</span>
            <select
              className="rounded-2xl border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] outline-none dark:border-slate-600 dark:bg-slate-900/60"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">全部</option>
              <option value="cash">現金</option>
              <option value="mobile">行動支付</option>
              <option value="credit">信用卡</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500">分類：</span>
            <select
              className="rounded-2xl border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] outline-none dark:border-slate-600 dark:bg-slate-900/60"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="all">全部</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500">排序：</span>
            <select
              className="rounded-2xl border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] outline-none dark:border-slate-600 dark:bg-slate-900/60"
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value)}
            >
              <option value="date_desc">日期：新→舊</option>
              <option value="date_asc">日期：舊→新</option>
              <option value="amount_desc">金額：高→低</option>
              <option value="amount_asc">金額：低→高</option>
            </select>
          </div>
        </div>

        <div className="space-y-1 text-[11px] text-slate-500">
          <div>收入：{formatCurrency(incomeTotal)} 元</div>
          <div>支出：{formatCurrency(expenseTotal)} 元</div>
          <div>結餘：{formatCurrency(netTotal)} 元</div>
          <div>共 {filteredTransactions.length} 筆紀錄</div>
        </div>

        {/* 列表 */}
        {filteredTransactions.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            尚未有任何紀錄，可從上方表單新增支出或收入。
          </p>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-start justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900/60"
              >
                {/* 左側 */}
                <div>
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{tx.title || "未命名紀錄"}</span>
                    {flowBadge(tx)}
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{tx.date}</span>

                    {/* 支付方式 tag */}
                    {tx.flowType !== "income" && renderPaymentBadge(tx)}

                    {/* ✅ 帳戶 tag（可點擊跳資產並展開） */}
                    {renderAccountBadge(tx)}

                    {tx.category && (
                      <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                        · {tx.category}
                      </span>
                    )}
                  </div>
                </div>

                {/* 右側 */}
                <div className="text-right">
                  <div
                    className={`text-sm font-semibold ${
                      tx.flowType === "income"
                        ? "text-emerald-600 dark:text-emerald-300"
                        : "text-slate-900 dark:text-slate-50"
                    }`}
                  >
                    {tx.flowType === "income" ? "+" : "-"}
                    {formatCurrency(tx.amount)} 元
                  </div>

                  <div className="mt-1 flex gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => navigate(`/transactions/${tx.id}/edit`)}
                      className="rounded-2xl border border-slate-300 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200"
                    >
                      編輯
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tx.id)}
                      className="rounded-2xl border border-red-300 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
                    >
                      刪除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
