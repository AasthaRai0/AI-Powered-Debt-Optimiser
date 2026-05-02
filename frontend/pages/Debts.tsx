import { useState, useMemo, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, Star, TrendingUp, ChevronDown, ArrowDown, Zap, CheckCircle2, Circle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DebtForm from '../components/DebtForm';
import EmptyState from '../components/ui/EmptyState';
import type { Debt } from '../types';
import { fmt, DEBT_COLORS } from '../utils/financialEngine';
import '../styles/Debts.css';

// ─── Types ────────────────────────────────────────────────────────────────────
type ScheduleRow = {
  label: string;
  interest: number;
  principal: number;
  balance: number;
  balanceDrop: number;
};

// key: "debtId::YYYY-MM"  value: amount paid (number)
type PaymentLog = Record<string, number>;

// ─── localStorage helpers ─────────────────────────────────────────────────────
const LS_KEY = 'debt_payment_log';

function loadPaymentLog(): PaymentLog {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function savePaymentLog(log: PaymentLog) {
  localStorage.setItem(LS_KEY, JSON.stringify(log));
}

// "2025-04" — current month key
function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// All past month keys for a debt: returns ["2025-01", "2025-02", ...]
function allMonthKeysSince(debtCreatedAt?: string, upToMonths = 24): string[] {
  const keys: string[] = [];
  const start = debtCreatedAt ? new Date(debtCreatedAt) : new Date();
  start.setDate(1);
  const now = new Date();
  now.setDate(1);
  const cur = new Date(start);
  let safety = 0;
  while (cur <= now && safety++ < upToMonths) {
    keys.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return keys;
}

function paymentKey(debtId: string, monthKey: string) {
  return `${debtId}::${monthKey}`;
}

// ─── Schedule helpers ─────────────────────────────────────────────────────────
function extractDebtSchedule(
  debt: Debt,
  monthlyEMI: { label: string; breakdown: { debtId: string; balance: number }[] }[],
  monthsToShow = 6
): ScheduleRow[] {
  const rows: ScheduleRow[] = [];
  const monthlyRate = debt.interestRate / 100 / 12;
  for (let i = 0; i < Math.min(monthsToShow, monthlyEMI.length); i++) {
    const month = monthlyEMI[i];
    const entry = month.breakdown.find(b => b.debtId === debt.id);
    if (!entry) break;
    if (i > 0 && rows[i - 1]?.balance <= 0) break;
    const prevBalance = i === 0 ? debt.amount : rows[i - 1].balance;
    if (prevBalance <= 0.01) break;
    const interest = parseFloat((prevBalance * monthlyRate).toFixed(2));
    const actualBalance = Math.max(0, entry.balance);
    const totalPaid = parseFloat(Math.max(0, prevBalance + interest - actualBalance).toFixed(2));
    const principal = parseFloat(Math.max(0, totalPaid - interest).toFixed(2));
    const balanceDrop = parseFloat(Math.max(0, prevBalance - actualBalance).toFixed(2));
    rows.push({ label: month.label, interest, principal, balance: actualBalance, balanceDrop });
  }
  return rows;
}

function localDebtSchedule(debt: Debt, monthsToShow = 6): ScheduleRow[] {
  const monthlyRate = debt.interestRate / 100 / 12;
  const rows: ScheduleRow[] = [];
  let balance = debt.amount;
  for (let m = 0; m < monthsToShow; m++) {
    if (balance <= 0.01) break;
    const d = new Date();
    d.setMonth(d.getMonth() + m);
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    const interest = parseFloat((balance * monthlyRate).toFixed(2));
    const payment = Math.min(debt.minimumPayment, balance + interest);
    const principal = parseFloat(Math.max(0, payment - interest).toFixed(2));
    balance = parseFloat(Math.max(0, balance - principal).toFixed(2));
    rows.push({ label, interest, principal, balance, balanceDrop: principal });
  }
  return rows;
}

// ─── Pay Modal ────────────────────────────────────────────────────────────────
function PayModal({
  debt,
  monthKey,
  existingAmount,
  onSave,
  onClose,
}: {
  debt: Debt;
  monthKey: string;
  existingAmount: number;
  onSave: (amount: number) => void;
  onClose: () => void;
}) {
  const [val, setVal] = useState(existingAmount > 0 ? String(existingAmount) : String(debt.minimumPayment));

  const amount = parseFloat(val) || 0;
  const label = new Date(monthKey + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="pay-modal-overlay" onClick={onClose}>
      <div className="pay-modal" onClick={e => e.stopPropagation()}>
        <div className="pay-modal-header">
          <div>
            <p className="text-[10px] text-white/30 uppercase font-bold mb-1">Mark payment</p>
            <h3 className="text-white font-bold text-base">{debt.name}</h3>
            <p className="text-white/40 text-xs">{label}</p>
          </div>
          <button className="pay-modal-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="pay-modal-body">
          <label className="text-[11px] text-white/40 uppercase font-bold block mb-2">
            Amount paid (₹)
          </label>
          <input
            type="number"
            className="pay-input"
            value={val}
            min={0}
            onChange={e => setVal(e.target.value)}
            autoFocus
          />
          <div className="pay-quick-btns">
            <button onClick={() => setVal(String(debt.minimumPayment))}>
              Min ({fmt(debt.minimumPayment)})
            </button>
            <button onClick={() => setVal(String(Math.round(debt.minimumPayment * 1.5)))}>
              1.5x
            </button>
            <button onClick={() => setVal(String(debt.minimumPayment * 2))}>
              2x
            </button>
          </div>
        </div>

        <div className="pay-modal-footer">
          {existingAmount > 0 && (
            <button className="pay-btn-remove" onClick={() => onSave(0)}>
              Remove payment
            </button>
          )}
          <button
            className="pay-btn-save"
            onClick={() => amount > 0 && onSave(amount)}
            disabled={amount <= 0}
          >
            <CheckCircle2 size={15} /> Save ₹{amount.toLocaleString('en-IN')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Debts() {
  const { debts, deleteDebt, avalancheResult, snowballResult, recommendedStrategy } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | undefined>();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [expandedDebt, setExpandedDebt] = useState<string | null>(null);

  // ── Payment tracking state ──
  const [paymentLog, setPaymentLog] = useState<PaymentLog>(loadPaymentLog);
  const [payModal, setPayModal] = useState<{ debt: Debt; monthKey: string } | null>(null);

  useEffect(() => { savePaymentLog(paymentLog); }, [paymentLog]);

  const logPayment = useCallback((debtId: string, monthKey: string, amount: number) => {
    setPaymentLog(prev => {
      const next = { ...prev };
      const k = paymentKey(debtId, monthKey);
      if (amount <= 0) delete next[k];
      else next[k] = amount;
      return next;
    });
    setPayModal(null);
  }, []);

  // ── Strategy result ──
  const result = recommendedStrategy === 'avalanche' ? avalancheResult : snowballResult;

  const priorityMap = useMemo(() => {
    const map: Record<string, number> = {};
    result?.repaymentOrder.forEach(r => { map[r.debtId] = r.order; });
    return map;
  }, [result]);

  const sortedDebts = useMemo(() =>
    [...debts].sort((a, b) => (priorityMap[a.id] ?? 99) - (priorityMap[b.id] ?? 99)),
    [debts, priorityMap]
  );

  const stats = useMemo(() => ({
    total: debts.reduce((s, d) => s + d.amount, 0),
    payment: debts.reduce((s, d) => s + d.minimumPayment, 0),
    avgRate: debts.length ? debts.reduce((s, d) => s + d.interestRate, 0) / debts.length : 0,
  }), [debts]);

  const handleActionDelete = (id: string) => {
    if (confirmDelete === id) { deleteDebt(id); setConfirmDelete(null); }
    else setConfirmDelete(id);
  };

  const toggleExpand = (id: string) =>
    setExpandedDebt(prev => prev === id ? null : id);

  const curMonthKey = currentMonthKey();

  return (
    <div className="debts-container">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <TrendingUp className="text-indigo-400" /> My Debts
          </h1>
          <p className="text-white/40 text-sm">Organized by {recommendedStrategy} strategy priority.</p>
        </div>
        <button className="btn-add-debt" onClick={() => { setEditDebt(undefined); setShowForm(true); }}>
          <Plus size={18} strokeWidth={2.5} /> Add New Debt
        </button>
      </div>

      {debts.length > 0 ? (
        <>
          {/* Summary Strip */}
          <div className="summary-ribbon">
            <div className="summary-item">
              <p className="text-[10px] text-white/30 uppercase font-bold mb-1">Total Balance</p>
              <p className="text-xl font-bold text-rose-400">{fmt(stats.total)}</p>
            </div>
            <div className="summary-item">
              <p className="text-[10px] text-white/30 uppercase font-bold mb-1">Monthly Min.</p>
              <p className="text-xl font-bold text-white">{fmt(stats.payment)}</p>
            </div>
            <div className="summary-item">
              <p className="text-[10px] text-white/30 uppercase font-bold mb-1">Accounts</p>
              <p className="text-xl font-bold text-white">{debts.length}</p>
            </div>
            <div className="summary-item">
              <p className="text-[10px] text-white/30 uppercase font-bold mb-1">Avg Rate</p>
              <p className="text-xl font-bold text-amber-400">{stats.avgRate.toFixed(1)}%</p>
            </div>
          </div>

          {/* Debt Cards */}
          <div className="space-y-4">
            {sortedDebts.map(debt => {
              const order = priorityMap[debt.id];
              const isPriority = order === 1;
              const color = DEBT_COLORS[debt.category] ?? '#6366f1';

              // ── Payment tracking calculations ──
              const thisMonthPaid = paymentLog[paymentKey(debt.id, curMonthKey)] ?? 0;
              const isThisMonthPaid = thisMonthPaid > 0;

              // All months this debt has existed
              const monthKeys = allMonthKeysSince((debt as any).createdAt, 24);
              const totalActuallyPaid = monthKeys.reduce(
                (sum, mk) => sum + (paymentLog[paymentKey(debt.id, mk)] ?? 0), 0
              );

              // Progress = total actually paid / (original amount + total paid so far)
              // Real progress: paid / (debt original amount)
              const originalAmount = (debt as any).originalAmount ?? debt.amount + totalActuallyPaid;
              const paidPct = originalAmount > 0
                ? Math.min(100, Math.round((totalActuallyPaid / originalAmount) * 100))
                : 0;

              // ── Schedule ──
              const emiData = result?.monthlyEMIDistribution;
              const schedule: ScheduleRow[] = emiData?.length
                ? extractDebtSchedule(debt, emiData, 6)
                : localDebtSchedule(debt, 6);

              const thisMonthSched = schedule[0];
              const isExpanded = expandedDebt === debt.id;

              const balanceDrop = thisMonthSched?.balanceDrop ?? 0;
              const balanceDropPct = debt.amount > 0
                ? Math.min(100, Math.round((balanceDrop / debt.amount) * 100))
                : 0;

              const totalThisMonth = (thisMonthSched?.interest ?? 0) + (thisMonthSched?.principal ?? 0);
              const interestPct = totalThisMonth > 0
                ? Math.min(100, Math.round(((thisMonthSched?.interest ?? 0) / totalThisMonth) * 100))
                : 0;
              const principalPct = 100 - interestPct;

              // Past months paid ticks (last 4 months before current)
              const pastMonths = monthKeys.slice(-5, -1); // last 4 excluding current

              return (
                <div key={debt.id} className={`debt-card ${isPriority ? 'priority-active' : ''} ${isThisMonthPaid ? 'debt-card-paid' : ''}`}>
                  <div className="flex items-start gap-4">
                    {/* Category dot */}
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                         style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Title row */}
                      <div className="flex items-center gap-3 mb-4">
                        <h3 className="font-bold text-white text-base truncate">{debt.name}</h3>
                        <span className="badge-label" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)' }}>
                          {debt.category}
                        </span>
                        {order && (
                          <span className={`badge-label flex items-center gap-1 ${isPriority ? 'priority-badge' : 'text-white/20'}`}>
                            {isPriority && <Star size={10} fill="currentColor" />}
                            #{order} Priority
                          </span>
                        )}
                        {/* THIS MONTH PAID BADGE */}
                        {isThisMonthPaid && (
                          <span className="paid-this-month-badge ml-auto">
                            <CheckCircle2 size={12} /> Paid {fmt(thisMonthPaid)}
                          </span>
                        )}
                      </div>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-[10px] text-white/25 uppercase font-bold mb-1">Balance</p>
                          <p className="font-bold text-white">{fmt(debt.amount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-white/25 uppercase font-bold mb-1">Interest</p>
                          <p className="font-bold text-amber-400">{debt.interestRate}%</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-white/25 uppercase font-bold mb-1">Min. Pay</p>
                          <p className="font-bold text-white">{fmt(debt.minimumPayment)}</p>
                        </div>
                        {debt.dueDate && (
                          <div>
                            <p className="text-[10px] text-white/25 uppercase font-bold mb-1">Due Date</p>
                            <p className="font-bold text-white/60">
                              {new Date(debt.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* ── PAYMENT HISTORY ROW ── */}
                      <div className="payment-history-row">
                        <span className="text-[10px] text-white/25 uppercase font-bold">Payment history</span>
                        <div className="payment-month-ticks">
                          {pastMonths.map(mk => {
                            const paid = paymentLog[paymentKey(debt.id, mk)] ?? 0;
                            const mLabel = new Date(mk + '-01').toLocaleDateString('en-IN', { month: 'short' });
                            return (
                              <div key={mk} className={`month-tick ${paid > 0 ? 'tick-paid' : 'tick-unpaid'}`} title={`${mLabel}: ${paid > 0 ? fmt(paid) : 'Not marked'}`}>
                                {paid > 0
                                  ? <CheckCircle2 size={13} />
                                  : <Circle size={13} />}
                                <span>{mLabel}</span>
                              </div>
                            );
                          })}
                          {/* Current month — clickable */}
                          <button
                            className={`month-tick month-tick-btn ${isThisMonthPaid ? 'tick-paid' : 'tick-current'}`}
                            onClick={() => setPayModal({ debt, monthKey: curMonthKey })}
                            title={isThisMonthPaid ? `Paid ${fmt(thisMonthPaid)} — click to edit` : 'Mark this month as paid'}
                          >
                            {isThisMonthPaid
                              ? <CheckCircle2 size={13} />
                              : <Circle size={13} />}
                            <span>
                              {new Date(curMonthKey + '-01').toLocaleDateString('en-IN', { month: 'short' })}
                              {!isThisMonthPaid && <span className="tick-cta">← tap</span>}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* ── THIS MONTH SNAPSHOT ── */}
                      {thisMonthSched && (
                        <div className="monthly-snapshot">
                          <div className="snapshot-header">
                            <Zap size={11} className="text-amber-400" />
                            <span className="text-[10px] font-bold text-white/40 uppercase">
                              This Month ({thisMonthSched.label})
                            </span>
                          </div>
                          <div className="snapshot-pills">
                            <div className="snapshot-pill balance-drop-pill">
                              <ArrowDown size={11} className="text-emerald-400" />
                              <span>
                                Balance drops by <strong className="text-emerald-400">{fmt(balanceDrop)}</strong>
                                <span className="text-white/30 ml-1">({balanceDropPct}%)</span>
                              </span>
                            </div>
                            <div className="snapshot-pill">
                              <span className="pill-dot interest-dot" />
                              <span>Interest <strong>{fmt(thisMonthSched.interest)}</strong></span>
                            </div>
                            <div className="snapshot-pill">
                              <span className="pill-dot principal-dot" />
                              <span>Principal cut <strong>{fmt(thisMonthSched.principal)}</strong></span>
                            </div>
                            <div className="snapshot-pill">
                              <span className="text-white/30 text-[10px]">→ Bal after pay:</span>
                              <strong className="text-white/70">{fmt(thisMonthSched.balance)}</strong>
                            </div>
                          </div>
                          <div className="split-bar-wrap">
                            <div className="split-bar">
                              <div className="split-bar-interest" style={{ width: `${interestPct}%` }} />
                              <div className="split-bar-principal" style={{ width: `${principalPct}%` }} />
                            </div>
                            <div className="split-bar-labels">
                              <span className="text-rose-400">{interestPct}% goes to interest</span>
                              <span className="text-emerald-400">{principalPct}% cuts debt</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ── PROGRESS BAR (now based on actual payments) ── */}
                      <div className="debt-progress-container mt-3">
                        <div className="flex justify-between text-[10px] font-bold text-white/20 mb-1">
                          <span>{paidPct}% CLEARED</span>
                          <span>{fmt(totalActuallyPaid)} PAID</span>
                        </div>
                        <div className="debt-progress-bg">
                          <div className="debt-progress-fill"
                               style={{ width: `${paidPct}%`, background: `linear-gradient(90deg, ${color}, #fff2)` }} />
                        </div>
                        {totalActuallyPaid === 0 && (
                          <p className="text-[10px] text-white/20 mt-1">
                            Mark payments above to track real progress
                          </p>
                        )}
                      </div>

                      {/* Toggle forecast */}
                      <button className="forecast-toggle" onClick={() => toggleExpand(debt.id)}>
                        <ChevronDown size={14} style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                        {isExpanded ? 'Hide' : 'Show'} 6-month forecast
                      </button>

                      {/* ── 6-MONTH FORECAST TABLE ── */}
                      {isExpanded && (
                        <div className="forecast-table-wrap">
                          <table className="forecast-table">
                            <thead>
                              <tr>
                                <th>Month</th>
                                <th>Interest</th>
                                <th>Principal cut</th>
                                <th>Balance left</th>
                                <th>Paid?</th>
                              </tr>
                            </thead>
                            <tbody>
                              {schedule.map((row, i) => {
                                // Match label to a month key (approximate)
                                const d = new Date();
                                d.setMonth(d.getMonth() + i);
                                const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                                const paid = paymentLog[paymentKey(debt.id, mk)] ?? 0;
                                const isCur = i === 0;
                                return (
                                  <tr key={i} className={isCur ? 'current-month-row' : ''}>
                                    <td>
                                      {row.label}
                                      {isCur && <span className="now-badge">now</span>}
                                    </td>
                                    <td className="text-rose-400">{fmt(row.interest)}</td>
                                    <td className="text-emerald-400">{fmt(row.principal)}</td>
                                    <td className="text-white/70">{fmt(row.balance)}</td>
                                    <td>
                                      {isCur ? (
                                        <button
                                          className={`forecast-pay-btn ${paid > 0 ? 'fpb-paid' : 'fpb-unpaid'}`}
                                          onClick={() => setPayModal({ debt, monthKey: mk })}
                                        >
                                          {paid > 0
                                            ? <><CheckCircle2 size={11} /> {fmt(paid)}</>
                                            : <><Circle size={11} /> Mark</>}
                                        </button>
                                      ) : paid > 0 ? (
                                        <span className="forecast-paid-tag"><CheckCircle2 size={11} /> {fmt(paid)}</span>
                                      ) : (
                                        <span className="text-white/15 text-[11px]">—</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          <p className="forecast-note">
                            * Based on {emiData?.length ? 'strategy simulation' : 'minimum payments only'}. Extra payments reduce balance faster.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <button className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 text-white/40 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
                              onClick={() => { setEditDebt(debt); setShowForm(true); }}>
                        <Edit3 size={16} />
                      </button>
                      <button className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${confirmDelete === debt.id ? 'bg-rose-500 text-white' : 'bg-white/5 text-white/40 hover:text-rose-400'}`}
                              onClick={() => handleActionDelete(debt.id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <EmptyState onAddDebt={() => setShowForm(true)} />
      )}

      {(showForm || editDebt) && (
        <DebtForm
          onClose={() => { setShowForm(false); setEditDebt(undefined); }}
          editDebt={editDebt}
        />
      )}

      {/* ── PAY MODAL ── */}
      {payModal && (
        <PayModal
          debt={payModal.debt}
          monthKey={payModal.monthKey}
          existingAmount={paymentLog[paymentKey(payModal.debt.id, payModal.monthKey)] ?? 0}
          onSave={(amount) => logPayment(payModal.debt.id, payModal.monthKey, amount)}
          onClose={() => setPayModal(null)}
        />
      )}
    </div>
  );
}