import { createContext, useContext, useEffect, useState } from "react";

const StoreContext = createContext(null);
const STORAGE_KEY = "credit-pwa-store";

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
  const addTransaction = (tx) => {
    setState((s) => ({
      ...s,
      transactions: [
        ...s.transactions,
        { ...tx, id: crypto.randomUUID() },
      ],
    }));
  };

  const updateTransaction = (id, updated) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.map((t) =>
        t.id === id ? { ...t, ...updated } : t
      ),
    }));
  };

  const deleteTransaction = (id) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.filter((t) => t.id !== id),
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
