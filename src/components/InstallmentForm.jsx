import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../hooks/usePersistentStore.jsx';

function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export default function InstallmentForm({ onSuccess }) {
  const { state, addInstallment } = useStore();
  const navigate = useNavigate();
  const { cards } = state;

  const [title, setTitle] = useState('');
  const [cardId, setCardId] = useState('');

  const [purchaseDate, setPurchaseDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [billDate, setBillDate] = useState('');

  const [months, setMonths] = useState('12');
  const [totalAmount, setTotalAmount] = useState('');

  const [annualRate, setAnnualRate] = useState('');
  const [note, setNote] = useState('');

  const selectedCard = cards.find((c) => c.id === cardId) ?? null;

  const monthlyAmount = useMemo(() => {
    const t = Number(totalAmount);
    const m = Number(months);
    if (!t || !m || !Number.isFinite(t) || !Number.isFinite(m)) return 0;
    return Math.round(t / m);
  }, [totalAmount, months]);

  useEffect(() => {
    if (!purchaseDate || !selectedCard?.closingDay) return;

    const closingDay = Number(selectedCard.closingDay);
    if (closingDay < 1 || closingDay > 31) return;

    const pd = new Date(purchaseDate);
    if (Number.isNaN(pd.getTime())) return;

    const first = new Date(pd);
    if (pd.getDate() > closingDay) first.setMonth(first.getMonth() + 1);

    const daysInMonth = getDaysInMonth(first.getFullYear(), first.getMonth());
    first.setDate(Math.min(closingDay, daysInMonth));

    const iso = first.toISOString().slice(0, 10);
    setStartDate(iso);
    setBillDate((prev) => prev || iso);
  }, [purchaseDate, selectedCard]);

  const endDate = useMemo(() => {
    if (!startDate || !months) return '';
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + Number(months));
    return d.toISOString().slice(0, 10);
  }, [startDate, months]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      id: crypto.randomUUID(),
      title: title.trim(),
      cardId: selectedCard?.id ?? null,
      cardName: selectedCard?.name ?? '未指定卡片',
      cardBillingDay: selectedCard?.billingDay ?? 25,
      billingDay: selectedCard?.billingDay ?? 25,
      purchaseDate: purchaseDate || null,
      startDate: startDate || purchaseDate || null,
      // v25: 帳單月份（YYYY-MM）—用於月帳單 / Dashboard 的月份統計
      startBillingMonth: (startDate || purchaseDate)
        ? new Date(startDate || purchaseDate).toISOString().slice(0, 7)
        : null,
      billDate: billDate || null,
      endDate: endDate || null,
      months: Number(months) || 0,
      totalAmount: Number(totalAmount) || 0,
      monthlyAmount,
      annualRate: annualRate ? Number(annualRate) : 0,
      note,
      createdAt: new Date().toISOString(),
    };

    addInstallment(payload);

    setTitle('');
    setCardId('');
    setPurchaseDate('');
    setStartDate('');
    setBillDate('');
    setMonths('12');
    setTotalAmount('');
    setAnnualRate('');
    setNote('');

    if (typeof onSuccess === "function") {
      onSuccess(payload);
    }
  };
  // 統一樣式
  const inputBase =
    'w-full h-12 rounded-xl border border-slate-300 bg-white px-4 text-[15px] shadow-sm ' +
    'focus:ring-2 focus:ring-primary-400 focus:border-primary-400 ' +
    'dark:border-slate-700 dark:bg-slate-900';

  const cardBase =
    'rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-800';

  const sectionTitle =
    'text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3';

  const labelMain =
    'text-sm font-medium leading-tight';

  const labelSub =
    'block text-xs text-slate-500 leading-tight';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* 交易資訊 */}
      <div className={cardBase}>
        <div className={sectionTitle}>交易資訊</div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className={labelMain}>交易名稱</label>
            <input
              type="text"
              className={inputBase}
              placeholder="例如：iPhone 17 Pro"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={labelMain}>使用信用卡</label>
              <button
                type="button"
                onClick={() => navigate('/cards/add', { state: { from: 'installments' } })}
                className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                ＋ 新增信用卡
              </button>
            </div>
            <select
              className={inputBase}
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
            >
              <option value="">（未指定卡片）</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 金額與期數 */}
      <div className={cardBase}>
        <div className={sectionTitle}>金額與期數</div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className={labelMain}>總金額 (NTD)</label>
            <input
              type="number"
              className={inputBase}
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className={labelMain}>期數（月）</label>
            <input
              type="number"
              className={inputBase}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-700 p-4 text-sm">
          <div className="flex justify-between">
            <span>每期預估金額</span>
            <span className="font-semibold text-primary-600 dark:text-primary-300">
              {monthlyAmount.toLocaleString()} 元
            </span>
          </div>

          {endDate && (
            <div className="mt-2 flex justify-between">
              <span>預估結束日期</span>
              <span className="font-semibold">{endDate}</span>
            </div>
          )}
        </div>
      </div>

      {/* 日期設定（直排三行） */}
      <div className={cardBase}>
        <div className={sectionTitle}>日期設定</div>

        <div className="space-y-4">
          {/* 消費日期 */}
          <div className="space-y-1">
            <label className={labelMain}>消費日期</label>
            <input
              type="date"
              className={inputBase}
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          {/* 首期入帳日 */}
          <div className="space-y-1">
            <label className={labelMain}>
              首期入帳日
              <span className={labelSub}>（自動計算，可修改）</span>
            </label>
            <input
              type="date"
              className={inputBase}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* 入帳日 */}
          <div className="space-y-1">
            <label className={labelMain}>
              入帳日
              <span className={labelSub}>（可選填）</span>
            </label>
            <input
              type="date"
              className={inputBase}
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 其他設定 */}
      <div className={cardBase}>
        <div className={sectionTitle}>其他設定</div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className={labelMain}>年利率 %（可留空）</label>
            <input
              type="number"
              step="0.01"
              className={inputBase}
              value={annualRate}
              onChange={(e) => setAnnualRate(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className={labelMain}>備註</label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] shadow-sm dark:border-slate-700 dark:bg-slate-900"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 儲存按鈕 */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-2xl bg-primary-500 px-6 py-3 text-white font-medium shadow active:scale-95 transition"
        >
          儲存分期
        </button>
      </div>
    </form>
  );
}
