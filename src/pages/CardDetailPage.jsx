import { Link, useNavigate, useParams } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";

export default function CardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useStore();

  const cards = Array.isArray(state.cards) ? state.cards : [];
  const installments = Array.isArray(state.installments) ? state.installments : [];
  const transactions = Array.isArray(state.transactions) ? state.transactions : [];

  const card = cards.find((c) => c.id === id);
  const currentStatementMonth = new Date().toISOString().slice(0, 7);

  if (!card) {
    return (
      <section className="space-y-4">
        <button onClick={() => navigate(-1)} className="text-xs underline">
          返回
        </button>
        <p className="text-sm">找不到此信用卡</p>
      </section>
    );
  }

  /** 此卡分期 */
  const cardInstallments = installments.filter((i) => i.cardId === id);

  /** 非分期刷卡 */
  const cardTx = transactions.filter(
    (t) => t.cardId === id && t.flowType === "expense" && !t.installmentId
  );

  /** 分期剩餘金額（帳單月一致） */
  const usedByInstallments = cardInstallments.reduce((sum, inst) => {
    const totalAmount = Number(inst.totalAmount) || 0;
    const totalPeriods = Number(inst.months) || 0;
    if (!totalAmount || !totalPeriods) return sum;

    const paidPeriods = transactions.filter(
      (t) =>
        t.installmentId === inst.id &&
        t.statementMonth &&
        t.statementMonth <= currentStatementMonth
    ).length;

    const paidAmount = Math.min(
      totalAmount,
      (totalAmount / totalPeriods) * paidPeriods
    );

    return sum + Math.max(0, totalAmount - paidAmount);
  }, 0);

  const usedByTx = cardTx.reduce(
    (sum, tx) => sum + (Number(tx.amount) || 0),
    0
  );

  const limit = Number(card.creditLimit) || 0;
  const used = usedByInstallments + usedByTx;
  const available = Math.max(0, limit - used);

  return (
    <section className="space-y-6">
      <header className="flex justify-between">
        <button onClick={() => navigate(-1)} className="text-xs underline">
          返回
        </button>
        <Link to={`/cards/${id}/edit`} className="text-xs border px-3 py-1 rounded">
          編輯
        </Link>
      </header>

      <div>
        <h2 className="text-lg font-semibold">{card.name}</h2>
        <div className="mt-3 rounded-3xl border p-4 text-sm">
          <div>信用額度：{limit.toLocaleString()} 元</div>
          <div>已使用：{used.toLocaleString()} 元</div>
          <div>可使用：{available.toLocaleString()} 元</div>
          <div>結帳日：每月 {card.closingDay} 日</div>
          <div>繳費截止日：每月 {card.dueDay} 日</div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">分期付款</h3>
        {cardInstallments.map((inst) => {
          const paidPeriods = transactions.filter(
            (t) =>
              t.installmentId === inst.id &&
              t.statementMonth &&
              t.statementMonth <= currentStatementMonth
          ).length;

          return (
            <div key={inst.id} className="rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="font-medium">{inst.title}</div>
              <div className="text-xs text-slate-500">
                已繳 {paidPeriods} / {inst.months} 期
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="text-sm font-semibold">刷卡紀錄</h3>
        {cardTx.map((tx) => (
          <div key={tx.id} className="rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="font-medium">{tx.title}</div>
            <div className="text-xs text-slate-500">
              {Number(tx.amount).toLocaleString()} 元 · {tx.date}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
