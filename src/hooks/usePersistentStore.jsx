import { createContext, useContext, useEffect, useState } from "react";
import { getAssetDelta } from "../utils/assetAccounting.js";

const StoreContext = createContext(null);
const STORAGE_KEY = "credit-pwa-store";

function normalizeAccountType(a) {
  const t = a?.type;
  if (t === "cash" || t === "bank" || t === "credit") return t;
  return "cash";
}

function toNumber(v) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function getAssetAccountId(tx) {
  if (!tx) return null;
  const paymentType = tx.paymentType || tx.paymentMethod;
  if (paymentType === "mobile") return tx.mobileWalletId || tx.accountId || null;
  return tx.accountId || null;
}

function applyDelta(s, accountId, delta) {
  const d = toNumber(delta);
  if (!accountId || d === 0) return s;

  const accounts = Array.isArray(s.accounts) ? s.accounts : [];
  const mobileWallets = Array.isArray(s.mobileWallets) ? s.mobileWallets : [];

  const hitAccount = accounts.some((a) => a?.id === accountId);
  if (hitAccount) {
    return {
      ...s,
      accounts: accounts.map((a) =>
        a?.id === accountId ? { ...a, balance: toNumber(a.balance) + d } : a
      ),
    };
  }

  const hitWallet = mobileWallets.some((w) => w?.id === accountId);
  if (hitWallet) {
    return {
      ...s,
      mobileWallets: mobileWallets.map((w) =>
        w?.id === accountId ? { ...w, balance: toNumber(w.balance) + d } : w
      ),
    };
  }

  // If unknown id, do nothing (safe)
  return s;
}

function safeCall(fn, fallback = undefined) {
  try {
    return fn();
  } catch (e) {
    console.error(e);
    return fallback;
  }
}

function normalizeInstallment(inst) {
  if (!inst) return inst;
  const months = Math.max(1, parseInt(inst.months ?? inst.installments ?? 1, 10) || 1);
  const totalAmount = Math.round(Number(inst.totalAmount) || 0);
  return { ...inst, months, totalAmount };
}

/* ============================
   預設 state
============================ */
function getDefaultState() {
  return {
    cards: [],
    accounts: [],
    mobileWallets: [],
    installments: [],
    transactions: [],
  };
}

/* ============================
   從 localStorage 載入
============================ */
function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return getDefaultState();
    const parsed = JSON.parse(saved) || {};

    const withId = (item) =>
      item.id ? item : { ...item, id: crypto.randomUUID() };

    return {
      cards: (parsed.cards || []).map(withId),
      accounts: (parsed.accounts || []).map(withId),
      mobileWallets: (parsed.mobileWallets || []).map((w) => ({
        ...withId(w),
        linkedAccountIds: Array.isArray(w.linkedAccountIds)
          ? w.linkedAccountIds
          : [],
        linkedCardIds: Array.isArray(w.linkedCardIds)
          ? w.linkedCardIds
          : [],
      })),
      installments: (parsed.installments || []).map(withId),
      transactions: (parsed.transactions || []).map(withId),
    };
  } catch (e) {
    console.error("[Store] load error", e);
    return getDefaultState();
  }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  /* 寫回 localStorage */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  /* ============================
     Accounts
  ============================ */
  const addAccount = (acc) => {
    setState((s) => ({
      ...s,
      accounts: [...s.accounts, { ...acc, id: crypto.randomUUID() }],
    }));
  };

  const updateAccount = (id, updated) => {
    setState((s) => ({
      ...s,
      accounts: s.accounts.map((a) =>
        a.id === id ? { ...a, ...updated } : a
      ),
    }));
  };

  const deleteAccount = (id) => {
    setState((s) => ({
      ...s,
      accounts: s.accounts.filter((a) => a.id !== id),
    }));
  };

  /* ============================
     Cards
  ============================ */
  const addCard = (card) => {
    setState((s) => ({
      ...s,
      cards: [...s.cards, { ...card, id: crypto.randomUUID() }],
    }));
  };

  const updateCard = (id, updated) => {
    setState((s) => ({
      ...s,
      cards: s.cards.map((c) =>
        c.id === id ? { ...c, ...updated } : c
      ),
    }));
  };

  const deleteCard = (id) => {
    setState((s) => ({
      ...s,
      cards: s.cards.filter((c) => c.id !== id),
    }));
  };

  /* ============================
     Mobile Wallets
  ============================ */
  const addMobileWallet = (wallet) => {
    setState((s) => ({
      ...s,
      mobileWallets: [
        ...s.mobileWallets,
        {
          id: crypto.randomUUID(),
          name: wallet.name || "未命名行動支付",
          linkedAccountIds: wallet.linkedAccountIds || [],
          linkedCardIds: wallet.linkedCardIds || [],
        },
      ],
    }));
  };

  const updateMobileWallet = (id, updated) => {
    setState((s) => ({
      ...s,
      mobileWallets: s.mobileWallets.map((w) =>
        w.id === id ? { ...w, ...updated } : w
      ),
    }));
  };

  const deleteMobileWallet = (id) => {
    setState((s) => ({
      ...s,
      mobileWallets: s.mobileWallets.filter((w) => w.id !== id),
    }));
  };

  /* ⭐ 關鍵：Settings 頁用的綁定更新 */
  const updateMobileWalletBindings = (walletId, bindings) => {
    setState((s) => ({
      ...s,
      mobileWallets: s.mobileWallets.map((w) =>
        w.id === walletId
          ? {
              ...w,
              linkedAccountIds: Array.isArray(bindings.linkedAccountIds)
                ? bindings.linkedAccountIds
                : [],
              linkedCardIds: Array.isArray(bindings.linkedCardIds)
                ? bindings.linkedCardIds
                : [],
            }
          : w
      ),
    }));
  };

  /* ============================
     Transactions
  ============================ */
/* ============================
   Transactions (Safe API + Asset Sync v27)
============================ */

const addTransaction = (tx) => {
  if (!tx) return { ok: false, error: "empty_tx" };

  const next = { ...tx, id: tx.id || crypto.randomUUID() };
  const delta = safeCall(() => getAssetDelta(next), 0);
  const assetId = safeCall(() => getAssetAccountId(next), null);

  setState((s) => {
    let s2 = {
      ...s,
      transactions: [...(Array.isArray(s.transactions) ? s.transactions : []), next],
    };
    return applyDelta(s2, assetId, delta);
  });

  return { ok: true, id: next.id };
};

const updateTransaction = (id, updated) => {
  if (!id) return { ok: false, error: "missing_id" };
  const patch = updated || {};

  setState((s) => {
    const list = Array.isArray(s.transactions) ? s.transactions : [];
    const old = list.find((t) => t?.id === id);
    if (!old) return s;

    const next = { ...old, ...patch };

    // Asset sync by delta difference and account change
    const oldDelta = safeCall(() => getAssetDelta(old), 0);
    const nextDelta = safeCall(() => getAssetDelta(next), 0);
    const oldAssetId = safeCall(() => getAssetAccountId(old), null);
    const nextAssetId = safeCall(() => getAssetAccountId(next), null);

    let s2 = {
      ...s,
      transactions: list.map((t) => (t?.id === id ? next : t)),
    };

    // rollback old, then apply new (handles accountId change safely)
    s2 = applyDelta(s2, oldAssetId, -oldDelta);
    s2 = applyDelta(s2, nextAssetId, nextDelta);

    return s2;
  });

  return { ok: true };
};

const deleteTransaction = (id) => {
  if (!id) return { ok: false, error: "missing_id" };

  setState((s) => {
    const list = Array.isArray(s.transactions) ? s.transactions : [];
    const old = list.find((t) => t?.id === id);
    if (!old) return s;

    const oldDelta = safeCall(() => getAssetDelta(old), 0);
    const oldAssetId = safeCall(() => getAssetAccountId(old), null);

    let s2 = {
      ...s,
      transactions: list.filter((t) => t?.id !== id),
    };
    s2 = applyDelta(s2, oldAssetId, -oldDelta);
    return s2;
  });

  return { ok: true };
};

// H: Transfer (pair transactions)
const transfer = ({ fromAccountId, toAccountId, amount, date, note }) => {
  const amt = Math.abs(toNumber(amount));
  if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || !(amt > 0)) {
    return { ok: false, error: "invalid_transfer" };
  }

  const transferId = crypto.randomUUID();
  const d = date || new Date().toISOString().slice(0, 10);

  // Out leg: expense from fromAccount
  const outTx = {
    id: crypto.randomUUID(),
    transferId,
    transferRole: "out",
    flowType: "transfer",
    transferType: "internal",
    title: note ? `轉出｜${note}` : "轉出",
    amount: amt,
    date: d,
    paymentType: "cash",
    accountId: fromAccountId,
          fromAccountId,
          toAccountId,
    category: null,
    note: note || "",
  };

  // In leg: income to toAccount
  const inTx = {
    id: crypto.randomUUID(),
    transferId,
    transferRole: "in",
    flowType: "transfer",
    transferType: "internal",
    title: note ? `轉入｜${note}` : "轉入",
    amount: amt,
    date: d,
    paymentType: "cash",
    accountId: toAccountId,
          fromAccountId,
          toAccountId,
    category: null,
    note: note || "",
  };

  // Use existing safe transaction APIs so asset sync is consistent
  const r1 = addTransaction(outTx);
  const r2 = addTransaction(inTx);
  if (!r1.ok || !r2.ok) return { ok: false, error: "transfer_failed" };
  return { ok: true, transferId, outId: outTx.id, inId: inTx.id };
};

const deleteTransfer = (transferId) => {
  if (!transferId) return { ok: false, error: "missing_transferId" };

  const ids = safeCall(() => {
    const list = Array.isArray(state.transactions) ? state.transactions : [];
    return list.filter((t) => t?.transferId === transferId).map((t) => t.id);
  }, []);

  if (!ids.length) return { ok: false, error: "not_found" };

  ids.forEach((id) => deleteTransaction(id));
  return { ok: true, deleted: ids.length };
};

const updateTransfer = (transferId, patch) => {
  if (!transferId) return { ok: false, error: "missing_transferId" };
  const p = patch || {};
  const amt = p.amount == null ? null : Math.abs(toNumber(p.amount));
  if (p.amount != null && !(amt > 0)) return { ok: false, error: "invalid_amount" };

  const list = Array.isArray(state.transactions) ? state.transactions : [];
  const legs = list.filter((t) => t?.transferId === transferId);
  if (legs.length === 0) return { ok: false, error: "not_found" };

  const out = legs.find((t) => t.transferRole === "out") || legs.find((t) => (t.flowType || t.type) === "expense");
  const inn = legs.find((t) => t.transferRole === "in") || legs.find((t) => (t.flowType || t.type) === "income");

  // Support changing accounts, date, note, amount
  if (out) {
    updateTransaction(out.id, {
      accountId: p.fromAccountId ?? out.accountId,
      date: p.date ?? out.date,
      note: p.note ?? out.note,
      title: p.note != null ? (p.note ? `轉出｜${p.note}` : "轉出") : out.title,
      amount: amt != null ? amt : out.amount,
    });
  }
  if (inn) {
    updateTransaction(inn.id, {
      accountId: p.toAccountId ?? inn.accountId,
      date: p.date ?? inn.date,
      note: p.note ?? inn.note,
      title: p.note != null ? (p.note ? `轉入｜${p.note}` : "轉入") : inn.title,
      amount: amt != null ? amt : inn.amount,
    });
  }

  return { ok: true };
};

// Public "safe" facade (non-throw)

// ---- Credit Card Payment (record as transfer-like tx, linked to cardId) ----
const ccPayment = (payload) => {
  // Credit card payment = expense paid by cash/bank account.
  // It should:
  // - decrease assets (cash/bank) via assetAccounting
  // - be recorded as a liability payment (NOT a consumption expense)
  // - be linked to cardId
  const p = payload || {};
  const fromAccountId = p.fromAccountId;
  const cardId = p.cardId;
  const amt = Math.abs(toNumber(p.amount));
  const date = p.date || new Date().toISOString().slice(0, 10);
  const note = (p.note ?? "").toString();

  if (!fromAccountId) return { ok: false, error: "missing_from_account" };
  if (!cardId) return { ok: false, error: "missing_card" };
  if (!(amt > 0)) return { ok: false, error: "invalid_amount" };

  // Use the unified transaction pipeline (applyDelta via getAssetDelta)
  // IMPORTANT: set flowType="transfer" so it won't be double-counted as spending.
  return addTransaction({
    id: crypto.randomUUID(),
    flowType: "transfer",
    transferType: "cc_payment",
    category: "信用卡繳款",
    paymentType: "cash",
    accountId: fromAccountId,
    cardId,
    amount: amt, // keep legacy convention: expenses use positive amount
    date,
    title: "信用卡繳款",
    note,
    createdAt: new Date().toISOString(),
  });
};


const safe = {
  transactions: {
    add: addTransaction,
    update: updateTransaction,
    remove: deleteTransaction,
  },
  transfer: {
    create: transfer,
    update: updateTransfer,
    remove: deleteTransfer,
  },ccPayment: {
  create: (p) => ccPayment(p),
},

  };


/* ============================
     Installments (v25)
  ============================ */
  const addInstallment = (inst) => {
    setState((s) => ({
      ...s,
      installments: [...s.installments, { ...inst, id: inst.id || crypto.randomUUID() }],
    }));
  };

  const updateInstallment = (id, updated) => {
    setState((s) => ({
      ...s,
      installments: s.installments.map((i) => (i.id === id ? normalizeInstallment({ ...i, ...updated }) : i)),
    }));
  };

  const deleteInstallment = (id) => {
    setState((s) => ({
      ...s,
      installments: s.installments.filter((i) => i.id !== id),
    }));
  };

  /* ============================
     Export
  ============================ */
  const value = {
    state,

    // accounts
    addAccount,
    updateAccount,
    deleteAccount,

    // cards
    addCard,
    updateCard,
    deleteCard,

    // mobile wallets
    addMobileWallet,
    updateMobileWallet,
    deleteMobileWallet,
    updateMobileWalletBindings,

    // transactions
    addTransaction,
    updateTransaction,
    deleteTransaction,

    transfer,

    updateTransfer,

    deleteTransfer,

    safe,

    // installments
    addInstallment,
    updateInstallment,
    deleteInstallment,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore 必須在 StoreProvider 內使用");
  return ctx;
}