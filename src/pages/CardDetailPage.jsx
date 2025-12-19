import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useBillingMonth } from "../hooks/useBillingMonth";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { selectCardSummary } from "../selectors/cardSelectors";

function formatCurrency(n) {
  const v = Number(n) || 0;
  return `NT$ ${v.toLocaleString("zh-TW")}`;
}

export default function CardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, safe } = useStore();

  const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
  const payFromAccounts = accounts.filter((a) => (a.type || "cash") !== "credit");

  const [showPay, setShowPay] = useState(false);
  const [payFromId, setPayFromId] = useState(payFromAccounts[0]?.id || "");
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState("");


  const card = useMemo(() => {
    const cards = Array.isArray(state?.cards) ? state.cards : [];
    return cards.find((c) => String(c.id) === String(id)) || null;
  }, [state, id]);

  // ⭐以該卡的「結帳日」作為帳單月切換基準（沒有就用 25）
  const cutoffDay = Number(card?.closingDay) || 25;
  const { billingMonth } = useBillingMonth(cutoffDay);
  const billingKey = billingMonth.toISOString().slice(0, 7);

  const summary = selectCardSummary(state, id, billingKey);

  if (!summary) {
    return <div className="p-4 text-sm text-gray-500">找不到信用卡資料</div>;
  }

  const {
    card: c,
    cardEntriesThisBill,
    usedAmount,
    creditLimit,
    availableAmount,
    installmentSummaries,
    statement
  } = summary;

  return (
    <div className="p-4 space-y-4">
<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
  <div className="text-sm text-gray-500">信用卡頁可直接操作還款；還款會計入支出（現金流），並釋放額度</div>
  <button
    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm hover:bg-gray-50"
    onClick={() => setShowPay((v) => !v)}
  >
    {showPay ? "關閉還款" : "信用卡還款"}
  </button>
</div>

{showPay && (
  <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
    <div className="mb-3 text-sm font-semibold">信用卡還款</div>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <label className="text-sm">
        <div className="mb-1 text-gray-600">付款帳戶</div>
        <select
          className="w-full rounded-xl border border-gray-200 px-3 py-2"
          value={payFromId}
          onChange={(e) => setPayFromId(e.target.value)}
        >
          {payFromAccounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>

      <label className="text-sm">
        <div className="mb-1 text-gray-600">金額</div>
        <input
          className="w-full rounded-xl border border-gray-200 px-3 py-2"
          inputMode="numeric"
          value={payAmount}
          onChange={(e) => setPayAmount(Number(e.target.value || 0))}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowPay(false);
            if (e.key === "Enter") {
              e.preventDefault();
              document.getElementById("ccpay-submit")?.click();
            }
          }}
        />
      </label>

      <label className="text-sm">
        <div className="mb-1 text-gray-600">日期</div>
        <input
          type="date"
          className="w-full rounded-xl border border-gray-200 px-3 py-2"
          value={payDate}
          onChange={(e) => setPayDate(e.target.value)}
        />
      </label>

      <label className="text-sm md:col-span-2">
        <div className="mb-1 text-gray-600">備註</div>
        <input
          className="w-full rounded-xl border border-gray-200 px-3 py-2"
          value={payNote}
          onChange={(e) => setPayNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowPay(false);
            if (e.key === "Enter") {
              e.preventDefault();
              document.getElementById("ccpay-submit")?.click();
            }
          }}
        />
      </label>
    </div>

    <div className="mt-4 flex justify-end gap-2">
      <button
        className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm hover:bg-gray-50"
        onClick={() => setShowPay(false)}
      >
        取消
      </button>
      <button
        id="ccpay-submit"
        className="rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white shadow hover:bg-indigo-700"
        onClick={() => {
          const res = safe?.ccPayment?.create?.({
            fromAccountId: payFromId,
            cardId: c.id,
            amount: payAmount,
            date: payDate,
            note: payNote,
          });
          if (res?.ok === false) {
            window.alert("還款失敗：" + (res.error || "unknown"));
            return;
          }
          setPayAmount(0);
          setPayNote("");
          setShowPay(false);
        }}
      >
        確認還款
      </button>
    </div>
  </div>
)}

      <div className="flex justify-between items-center">
        <div>
          <div className="text-xl font-bold">{c.name}</div>
          <div className="text-sm text-gray-500">帳單月：{billingKey}</div>
        </div>
        <button
          className="px-3 py-1 rounded-lg border text-sm"
          onClick={() => navigate(`/cards/${c.id}/edit`)}
        >
          編輯
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow">
          <div className="text-xs text-gray-500">信用額度</div>
          <div className="text-xl font-bold">{formatCurrency(creditLimit)}</div>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow">
          <div className="text-xs text-gray-500">已使用（本期尚欠）</div>
          <div className="text-xl font-bold text-red-600">{formatCurrency(usedAmount)}</div>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow">
          <div className="text-xs text-gray-500">剩餘額度</div>
          <div className="text-xl font-bold text-green-600">{formatCurrency(availableAmount)}</div>
        </div>
      </div>

      {/* 本期刷卡紀錄 */}
      <div className="rounded-2xl bg-white p-4 shadow">
        <div className="font-bold mb-2">本期刷卡記錄</div>
        {cardEntriesThisBill.length === 0 ? (
          <div className="text-sm text-gray-500">本期尚無刷卡紀錄</div>
        ) : (
          <div className="space-y-2">
            {cardEntriesThisBill.map((tx) => (
              <div key={tx.id || `${tx.date}-${tx.title}-${tx.amount}`} className="flex justify-between border-b pb-2">
                <div>
                  <div className="font-medium">{tx.title || "刷卡"}</div>
                  <div className="text-xs text-gray-500">{tx.date}</div>
                </div>
                <div className="font-bold text-red-600">-{formatCurrency(tx.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 分期付款 */}
      <div className="rounded-2xl bg-white p-4 shadow">
        <div className="font-bold mb-2">分期付款</div>
        {installmentSummaries.length === 0 ? (
          <div className="text-sm text-gray-500">尚無分期</div>
        ) : (
          <div className="space-y-2">
            {installmentSummaries.map((it) => (
              <div key={it.id} className="flex justify-between items-center">
                <div>
                  <div className="font-medium">{it.title}</div>
                  <div className="text-xs text-gray-500">已繳 {it.paid} / {it.total} 期</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 帳單摘要（應繳/已繳/剩餘/到期日） */}
      {statement ? (
        <div className="rounded-2xl bg-white p-4 shadow">
          <div className="font-bold mb-2">本期帳單摘要</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
            <div>
              <div className="text-xs text-gray-500">本期應繳</div>
              <div className="font-semibold">{formatCurrency(statement.total)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">已繳</div>
              <div className="font-semibold">{formatCurrency(statement.paidTotal)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">剩餘</div>
              <div className="font-semibold text-red-600">{formatCurrency(statement.remaining)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">到期日</div>
              <div className="font-semibold">{statement.dueDate ? String(statement.dueDate).replaceAll("-", "/") : "-"}</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
