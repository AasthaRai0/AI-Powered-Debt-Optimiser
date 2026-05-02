import { useMemo, useState } from 'react';
import {
  IndianRupee, TrendingDown, Calendar, Sparkles, Wallet,
  Plus, Clock, Loader2, CheckCircle2, Lightbulb
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/ui/StatCard';
import DebtForm from '../components/DebtForm';
import { fmt, fmtMonths, totalBalance, DEBT_COLORS, generateMonthlyData } from '../utils/financialEngine';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { LineChart, Line, XAxis, YAxis } from 'recharts';
import '../styles/Overview.css';
import api from '../src/api';

// Interface for new Gemini response format
interface AIResponse {
  summary: string;
  recommendations: string[];
  strategy?: string;
  estimatedPayoffMonths?: number;
  potentialSavings?: number;
}

export default function Overview() {
  const { 
    debts, 
    budget, 
    avalancheResult, 
    snowballResult, 
    recommendedStrategy, 
    availableBudget 
  } = useApp();
  
  const [showForm, setShowForm] = useState(false);
  
  // AI related states
  const [loading, setLoading] = useState(false);
  const [aiData, setAiData] = useState<AIResponse | null>(null);

  const total = useMemo(() => totalBalance(debts), [debts]);
  const chartData = useMemo(() => {
  return generateMonthlyData(debts, recommendedStrategy);
}, [debts, recommendedStrategy]);
  
  // Strategy Logic
  const result = recommendedStrategy === 'avalanche' ? avalancheResult : snowballResult;
  const months = result?.monthsToFreedom ?? 0;
  const saved = result?.totalInterestSaved ?? 0;
  const freeDate = result?.debtFreeDate;

  // New logic for fetching Gemini advice
  const fetchAIInsights = async () => {
    if (debts.length === 0) return alert("Please add some debts first!");
    setLoading(true);
    setAiData(null); // Clear old advice
    try {
      const res = await api.post('/ai/advice', { 
        debts, 
        budget: { 
          monthlyIncome: budget.monthlyIncome, 
          monthlyExpenses: budget.monthlyExpenses 
        } 
      });
      setAiData(res.data.data);
    } catch (err) {
      console.error("AI Error:", err);
      // Optional: set a fallback message structure
      setAiData({
        summary: "Could not connect to AI advisor. Please check your configuration and try again.",
        recommendations: []
      });
    } finally {
      setLoading(false);
    }
  };

  const pieData = debts.map(d => ({
    name: d.name, 
    value: d.amount,
    fill: DEBT_COLORS[d.category] ?? '#6366f1',
  }));

  return (
    <div className="overview-container">
      {/* Header */}
      <div className="overview-header">
        <div className="overview-title">
          <h1>Financial Overview</h1>
          <p>Your detailed debt summary and AI-driven insights</p>
        </div>
        <button className="btn-add-debt" onClick={() => setShowForm(true)}>
          <Plus size={18} strokeWidth={2.5} /> Add Debt
        </button>
      </div>

      {/* Stats Grid - All 6 Cards are Restored */}
      <div className="stat-grid">
        <StatCard
          title="Total Debt"
          value={fmt(total)}
          subtitle={`${debts.length} active accounts`}
          icon={<IndianRupee size={18} />}
          gradient="linear-gradient(135deg,#f43f5e,#e11d48)"
          glow="card-glow-rose"
        />
        <StatCard
          title="Available Budget"
          value={fmt(Math.max(0, availableBudget))}
          subtitle={`${fmt(budget.monthlyIncome)} income · ${fmt(budget.monthlyExpenses)} exp.`}
          icon={<Wallet size={18} />}
          gradient="linear-gradient(135deg,#10b981,#059669)"
          glow="card-glow-green"
        />
        <StatCard
          title="Interest Saved"
          value={fmt(saved)}
          subtitle="vs. no extra payments"
          icon={<Sparkles size={18} />}
          gradient="linear-gradient(135deg,#f59e0b,#d97706)"
          glow="card-glow-amber"
        />
      </div>

      <div className="stat-grid" style={{ marginTop: '-8px' }}>
        <StatCard
          title="Debt-Free Date"
          value={freeDate ? freeDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—'}
          subtitle={months ? `${fmtMonths(months)} from today` : 'Add debts to calculate'}
          icon={<Calendar size={18} />}
          gradient="linear-gradient(135deg,#8b5cf6,#7c3aed)"
          glow="card-glow-purple"
          badge={recommendedStrategy.toUpperCase()}
        />
        <StatCard
          title="Avg. Interest Rate"
          value={debts.length ? `${(debts.reduce((s, d) => s + d.interestRate, 0) / debts.length).toFixed(1)}%` : '—'}
          subtitle="Across all liabilities"
          icon={<TrendingDown size={18} />}
          gradient="linear-gradient(135deg,#06b6d4,#0891b2)"
          glow="card-glow-cyan"
        />
        <StatCard
          title="Monthly Payment"
          value={fmt(debts.reduce((s, d) => s + d.minimumPayment, 0))}
          subtitle="Minimum required"
          icon={<Clock size={18} />}
          gradient="linear-gradient(135deg,#6366f1,#4f46e5)"
          glow="card-glow-blue"
        />
      </div>

      {/* Main Content Row */}
      <div className="main-row">
        {/* Left: Chart Section */}
        <div className="glass-card chart-section">
          <h3 className="card-title">Debt Distribution</h3>
          <div className="chart-box" style={{ height: '220px' }}>
            {debts.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" innerRadius={60} outerRadius={85} paddingAngle={5} strokeWidth={0}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip 
                    contentStyle={{background: '#101018', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px'}}
                    itemStyle={{color: '#fff'}}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-text">No debts yet</div>
            )}
          </div>
          <div className="debt-list" style={{ marginTop: '20px' }}>
            {debts.slice(0, 4).map(d => (
              <div key={d.id} className="data-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: DEBT_COLORS[d.category] }} />
                  <span style={{ color: 'rgba(255,255,255,0.6)' }}>{d.name}</span>
                </div>
                <span style={{ fontWeight: 'bold' }}>{fmt(d.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: AI Strategic Advisor (Updated Box) */}
        <div className="glass-card ai-insight-card">
          <div className="ai-card-header">
            <div className="flex items-center gap-2">
              <div className="ai-icon-spark">
                <Sparkles size={16} />
              </div>
              <h3>AI Strategic Advisor</h3>
            </div>
            <span className="ai-badge">
              {recommendedStrategy.toUpperCase()} METHOD
            </span>
            {/* The Generate Button is kept, just aligned */}
            <button 
              onClick={fetchAIInsights} 
              disabled={loading}
              className={`ai-generate-btn ${loading ? 'loading' : ''}`}
              style={{ marginLeft: 'auto' }}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : 'Generate Plan'}
            </button>
          </div>

          <div className="ai-content-area">
            {/* This replaces the old simple text AI-box. 
              We are now rendering the structured Gemini JSON data.
            */}
            {!aiData && !loading && (
              <div className="ai-placeholder">
                <Lightbulb size={32} className="text-white/10 mb-2" />
                <p>Click "Generate Plan" for a personalized debt payoff plan from AI.</p>
              </div>
            )}

            {aiData && (
              <div className="ai-results-wrapper animate-in fade-in duration-700">
                <div className="ai-summary-box">
                  {/* Summary comes first */}
                  <p>{aiData.summary || "No summary available"}</p>
                </div>
                {/* Then follow the recommendations list */}
                {Array.isArray(aiData?.recommendations) && aiData.recommendations.length > 0 && (
                  <div className="ai-tips-grid">
                    {aiData.recommendations.map((tip, idx) => (
                      <div key={idx} className="ai-tip-item">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

<div className="glass-card">
  <h3 style={{ marginBottom: "20px" }}>Debt Payoff Timeline</h3>

  <div style={{ height: "250px" }}>
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData}>
        <XAxis dataKey="month" stroke="#888" />
        <YAxis stroke="#888" />
        <Tooltip
          contentStyle={{
            background: "#101018",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "10px"
          }}
        />
        <Line
          type="monotone"
          dataKey="balance"
          stroke="#6366f1"
          strokeWidth={3}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
</div>

          {/* Detailed Strategy Comparison Grid is ALSO Restored (kept at the bottom) */}
          <div className="comparison-grid" style={{ marginTop: '24px' }}>
            {[
              { label: 'Avalanche', res: avalancheResult, color: '#6366f1' },
              { label: 'Snowball', res: snowballResult, color: '#10b981' }
            ].map(({ label, res, color }) => (
              <div key={label} className="sub-card" style={{ padding: '20px' }}>
                <p style={{ color, fontWeight: 'bold', fontSize: '13px', marginBottom: '16px', letterSpacing: '1px' }}>{label.toUpperCase()}</p>
                <div className="data-row">
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>Months</span>
                  <span style={{ fontWeight: 'bold' }}>{res?.monthsToFreedom ?? '—'}</span>
                </div>
                <div className="data-row">
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>Total Int.</span>
                  <span style={{ fontWeight: 'bold' }}>{res ? fmt(res.totalInterestPaid) : '—'}</span>
                </div>
                <div className="data-row">
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>Saved</span>
                  <span style={{ fontWeight: 'bold', color: '#6ee7b7' }}>{res ? fmt(res.totalInterestSaved) : '—'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showForm && <DebtForm onClose={() => setShowForm(false)} />}
    </div>
  );
}