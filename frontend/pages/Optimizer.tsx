import { useMemo, useState } from 'react';
import {
  Brain, Zap, Snowflake, CheckCircle2,
  TrendingDown, IndianRupee, Clock, Sparkles, Loader2, Lightbulb
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmt, fmtMonths, DEBT_COLORS } from '../utils/financialEngine';
import type { Strategy } from '../types';
import EmptyState from '../components/ui/EmptyState';
import DebtForm from '../components/DebtForm';
import api from '../src/api';
import '../styles/Optimiser.css';

interface AIAdvice {
  summary: string;
  recommendations: string[];
}

export default function Optimizer() {
  const {
    debts, strategy, setStrategy, snowballResult,
    avalancheResult, recommendedStrategy, budget
  } = useApp();

  const [showForm, setShowForm] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<AIAdvice | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  // Current active strategy result
  const activeResult = strategy === 'avalanche' ? avalancheResult : snowballResult;

  // Empty state handling
  if (!debts.length) return (
    <>
      <EmptyState onAddDebt={() => setShowForm(true)} />
      {showForm && <DebtForm onClose={() => setShowForm(false)} />}
    </>
  );

  // AI Advice Fetcher - Fixed Payload for Backend
  const fetchAiAdvice = async () => {
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await api.post('/ai/advice', { 
        debts, 
        budget: { 
          monthlyIncome: budget.monthlyIncome, 
          monthlyExpenses: budget.monthlyExpenses 
        } 
      });
      setAiAdvice(res.data.data);
    } catch (err) {
      console.error(err);
      setAiError('Failed to fetch AI advice. Please check your connection.');
    } finally {
      setLoadingAi(false);
    }
  };

  const strategies = [
    {
      id: 'avalanche' as Strategy,
      label: 'Avalanche',
      icon: Zap,
      color: '#6366f1',
      desc: 'Targets the highest interest rate debt first. Mathematically saves the most money.',
      badge: 'Best for Savings',
    },
    {
      id: 'snowball' as Strategy,
      label: 'Snowball',
      icon: Snowflake,
      color: '#10b981',
      desc: 'Targets the smallest balance first. Great for psychological momentum.',
      badge: 'Best for Motivation',
    },
  ] as const;

  return (
    <div className="optimizer-container">
      {/* Header */}
      <header className="opt-header">
        <div className="flex items-center gap-3">
          <div className="icon-box-indigo">
            <Brain size={22} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">AI Debt Optimizer</h1>
            <p className="text-sm text-white/40">Select and analyze the best payoff strategy</p>
          </div>
        </div>
      </header>

      {/* Strategy Selector Card */}
      <div className="opt-card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-indigo-400" />
            <span className="font-bold text-white">Choose Your Path</span>
          </div>
          {recommendedStrategy === strategy && (
            <span className="ai-badge-recommended">
              <CheckCircle2 size={13} /> AI Recommended
            </span>
          )}
        </div>

        <div className="strategy-grid">
          {strategies.map(s => {
            const Icon = s.icon;
            const isActive = strategy === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setStrategy(s.id)}
                className={`strategy-btn ${isActive ? 'active' : ''}`}
                style={{
                  background: isActive ? `${s.color}10` : 'rgba(255,255,255,0.02)',
                  borderColor: isActive ? s.color : 'rgba(255,255,255,0.05)'
                }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="icon-box" style={{ backgroundColor: `${s.color}20` }}>
                    <Icon size={20} color={s.color} />
                  </div>
                  <h3 className="font-bold text-white">{s.label}</h3>
                </div>
                <p className="text-xs text-white/50 leading-relaxed mb-4">{s.desc}</p>
                <span className="badge-pills" style={{ backgroundColor: `${s.color}15`, color: s.color }}>
                  {s.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Analysis Section - New JSON Logic */}
      <div className="opt-card ai-section">
         <div className="flex gap-5">
            <div className="ai-brain-icon">
               <Brain size={24} className="text-indigo-400" />
            </div>
            <div className="flex-1">
               <div className="flex justify-between items-center mb-5">
                  <div>
                    <h3 className="font-bold text-white">AI Deep Analysis</h3>
                    <p className="text-[11px] text-white/30">Personalized insights based on your budget</p>
                  </div>
                  <button 
                    className={`btn-ai-generate ${loadingAi ? 'loading' : ''}`} 
                    onClick={fetchAiAdvice} 
                    disabled={loadingAi}
                  >
                    {loadingAi ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {loadingAi ? 'Analyzing...' : 'Generate Plan'}
                  </button>
               </div>

               {aiError && <div className="error-msg">{aiError}</div>}

               {!aiAdvice && !loadingAi && (
                 <div className="ai-empty-prompt">
                    <Lightbulb size={24} className="text-white/10 mb-2" />
                    <p>Click "Generate Plan" to see your custom AI advice.</p>
                 </div>
               )}

               {aiAdvice && (
                 <div className="ai-result-content animate-in fade-in duration-500">
                    <div className="ai-summary-text">
                       {aiAdvice.summary}
                    </div>
                    <div className="ai-recommendations-list">
                       {aiAdvice.recommendations.map((tip, i) => (
                         <div key={i} className="ai-tip-row">
                            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                            <span>{tip}</span>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
         </div>
      </div>

      {/* Repayment Forecast Table */}
      {activeResult?.monthlyEMIDistribution && (
        <div className="opt-card">
          <div className="flex items-center gap-2 mb-6">
            <Clock size={18} className="text-indigo-400" />
            <h3 className="font-bold text-white">12-Month Payoff Forecast</h3>
          </div>
          <div className="overflow-x-auto border border-white/5 rounded-xl">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th className="text-right">Balance Remaining</th>
                  <th className="text-right">Total Payment</th>
                  <th className="text-right">Interest Paid</th>
                </tr>
              </thead>
              <tbody>
                {activeResult.monthlyEMIDistribution.slice(0, 12).map((row, i) => (
                  <tr key={i} className="hover:bg-white/[0.02]">
                    <td className="text-white/50">{row.label}</td>
                    <td className="text-right font-bold text-white">{fmt(row.totalBalance)}</td>
                    <td className="text-right text-emerald-400 font-medium">{fmt(row.totalPayment)}</td>
                    <td className="text-right text-rose-400/80">{fmt(row.totalInterest)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && <DebtForm onClose={() => setShowForm(false)} />}
    </div>
  );
}