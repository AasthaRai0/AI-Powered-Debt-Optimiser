import { useState } from 'react';
import {
  Wallet, TrendingUp, TrendingDown, IndianRupee,
  AlertCircle, CheckCircle, Lightbulb, Shield, ArrowUpRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmt, estimateCreditScore } from '../utils/financialEngine';
import '../styles/Budget.css';

const EXPENSE_CATEGORIES = [
  { label: 'Housing', key: 'housing', icon: '🏠', default: 1500 },
  { label: 'Food & Grocery', key: 'food', icon: '🛒', default: 500 },
  { label: 'Transport', key: 'transport', icon: '🚗', default: 400 },
  { label: 'Utilities', key: 'utilities', icon: '💡', default: 200 },
  { label: 'Entertainment', key: 'entertain', icon: '🎬', default: 200 },
  { label: 'Healthcare', key: 'health', icon: '🏥', default: 150 },
];

export default function Budget() {
  const { budget, setBudget, debts } = useApp();
  const [income, setIncome] = useState(String(budget.monthlyIncome));
  const [expenses, setExpenses] = useState<Record<string, string>>(
    Object.fromEntries(EXPENSE_CATEGORIES.map(c => [c.key, String(c.default)]))
  );

  const totalExpenses = Object.values(expenses).reduce((s, v) => s + (+v || 0), 0);
  const available = (+income || 0) - totalExpenses;
  const debtPayments = debts.reduce((s, d) => s + d.minimumPayment, 0);
  const trueExtra = Math.max(0, available - debtPayments);
  const dti = +income > 0 ? (debtPayments / +income) * 100 : 0;

  const handleApply = () => {
    setBudget({ monthlyIncome: +income || 0, monthlyExpenses: totalExpenses });
  };

  const totalDebt = debts.reduce((s, d) => s + d.amount, 0);
  const creditInfo = estimateCreditScore(totalDebt, totalDebt * 1.5, +income || 1);

  const dtiColor = dti > 43 ? '#f43f5e' : dti > 35 ? '#f59e0b' : '#10b981';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Wallet className="text-indigo-400" /> Budget Planner
          </h1>
          <p className="text-white/40 text-sm mt-1">Optimize your cash flow for faster debt freedom.</p>
        </div>
      </div>

      <div className="budget-grid">
        {/* Left Section: Inputs */}
        <div className="space-y-6">
          <div className="glass-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <TrendingUp size={18} />
              </div>
              <h3 className="text-lg font-semibold">Income & Allocation</h3>
            </div>

            <div className="field-group mb-6">
              <label className="field-label">Monthly Take-home Income</label>
              <div className="input-wrapper">
                <IndianRupee size={16} className="input-icon" />
                <input
                  type="number"
                  className="budget-input"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                />
              </div>
            </div>

            <label className="field-label mb-4 block">Expense Breakdown</label>
            <div className="input-grid">
              {EXPENSE_CATEGORIES.map(cat => (
                <div key={cat.key} className="field-group">
                  <span className="text-[12px] text-white/50">{cat.icon} {cat.label}</span>
                  <div className="input-wrapper">
                    <IndianRupee size={14} className="input-icon" />
                    <input
                      type="number"
                      className="budget-input"
                      value={expenses[cat.key]}
                      onChange={(e) => setExpenses(prev => ({ ...prev, [cat.key]: e.target.value }))}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button className="btn-add-debt w-full justify-center mt-4" onClick={handleApply}>
              Save & Update Plan
            </button>
          </div>

          {/* AI Insights Section */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/20 uppercase tracking-widest">AI Financial Health Check</h4>
            {dti > 43 && (
              <div className="insight-card" style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)' }}>
                <AlertCircle className="text-rose-400 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-rose-400">High DTI Warning</p>
                  <p className="text-xs text-white/50 leading-relaxed">Your Debt-to-Income ratio is {dti.toFixed(1)}%. Lenders prefer below 43%.</p>
                </div>
              </div>
            )}
            {trueExtra > 500 && (
              <div className="insight-card" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                <CheckCircle className="text-emerald-400 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-emerald-400">Optimization Opportunity</p>
                  <p className="text-xs text-white/50 leading-relaxed">You have {fmt(trueExtra)} extra. Adding this to your smallest debt will save you months!</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Metrics */}
        <div className="space-y-6">
          <div className="glass-card">
            <h3 className="text-sm font-bold mb-4 opacity-60 flex items-center justify-between">
              Cash Flow <ArrowUpRight size={14} />
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40">Total Income</span>
                <span className="text-sm font-bold text-emerald-400">{fmt(+income || 0)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40">Min. Debt Duty</span>
                <span className="text-sm font-bold text-rose-400">-{fmt(debtPayments)}</span>
              </div>
              <div className="h-[1px] bg-white/5" />
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-white">Net Disposable</span>
                <span className="text-lg font-black text-indigo-400">{fmt(trueExtra)}</span>
              </div>
            </div>
          </div>

          {/* DTI Gauge */}
          <div className="glass-card">
            <h3 className="text-xs font-bold mb-4 opacity-60">DTI Ratio</h3>
            <div className="text-3xl font-black mb-2" style={{ color: dtiColor }}>{dti.toFixed(1)}%</div>
            <div className="progress-container">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, dti)}%`, background: dtiColor }}
              />
            </div>
            <p className="text-[10px] text-white/30 uppercase font-bold tracking-tighter">Healthy: &lt; 36% | Critical: &gt; 43%</p>
          </div>

          {/* Credit Score Gauge */}
          <div className="glass-card overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={16} className="text-indigo-400" />
              <h3 className="text-xs font-bold opacity-60">Estimated Credit Score</h3>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black" style={{ color: creditInfo.color }}>{creditInfo.score}</span>
              <span className="text-xs font-bold opacity-40 uppercase">{creditInfo.band}</span>
            </div>
            <div
              className="h-1.5 w-full rounded-full mt-4"
              style={{ background: 'linear-gradient(90deg, #f43f5e, #f59e0b, #10b981)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}