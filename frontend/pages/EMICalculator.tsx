import { useState, useMemo } from 'react';
import { Calculator, DollarSign, Percent, Calendar, TrendingDown } from 'lucide-react';
import { fmt } from '../utils/financialEngine';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import '../styles/EMICalculator.css';

export default function EMICalculator() {
  const [principal, setPrincipal] = useState('10000');
  const [rate, setRate] = useState('8.5');
  const [tenure, setTenure] = useState('36');

  const result = useMemo(() => {
    const P = +principal, r = +rate / 100 / 12, n = +tenure;
    if (!P || !r || !n) return null;
    
    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;
    
    let balance = P;
    const schedule = Array.from({ length: n }, (_, i) => {
      const interest = balance * r;
      const principalPaid = emi - interest;
      balance = Math.max(0, balance - principalPaid);
      return { 
        month: i + 1, 
        payment: emi, 
        principal: principalPaid, 
        interest: interest, 
        balance: balance 
      };
    });
    
    return { emi, totalPayment, totalInterest, schedule };
  }, [principal, rate, tenure]);

  const principalPct = result ? +((+principal / result.totalPayment) * 100).toFixed(1) : 0;
  const interestPct = 100 - principalPct;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
          <Calculator size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">EMI Calculator</h1>
          <p className="text-sm text-white/40">Calculate monthly installments & amortization schedule</p>
        </div>
      </div>

      <div className="emi-grid">
        {/* Left: Input Panel */}
        <div className="glass-card">
          <h3 className="text-lg font-bold mb-6">Loan Details</h3>
          
          <div className="input-group">
            <label className="input-label">Principal Amount</label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
              <input 
                type="number" 
                className="emi-input-field" 
                value={principal} 
                onChange={(e) => setPrincipal(e.target.value)} 
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Interest Rate (%)</label>
            <div className="relative">
              <Percent size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
              <input 
                type="number" 
                className="emi-input-field" 
                value={rate} 
                onChange={(e) => setRate(e.target.value)} 
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Tenure: {tenure} Months</label>
            <div className="relative">
              <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
              <input 
                type="number" 
                className="emi-input-field" 
                value={tenure} 
                onChange={(e) => setTenure(e.target.value)} 
              />
            </div>
            <input 
              type="range" 
              className="tenure-slider" 
              min="1" max="360" 
              value={tenure} 
              onChange={(e) => setTenure(e.target.value)} 
            />
          </div>

          {result && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <div className="result-row">
                <span className="text-white/40">Monthly EMI</span>
                <span className="font-bold text-indigo-400">{fmt(result.emi)}</span>
              </div>
              <div className="result-row">
                <span className="text-white/40">Total Interest</span>
                <span className="font-bold text-rose-400">{fmt(result.totalInterest)}</span>
              </div>
              <div className="result-row border-none">
                <span className="text-white/40 font-bold text-white">Total Amount</span>
                <span className="font-bold text-white">{fmt(result.totalPayment)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Charts & Table */}
        <div className="space-y-6">
          {/* Amortization Chart */}
          <div className="glass-card">
            <h3 className="text-sm font-bold opacity-40 uppercase tracking-widest mb-6">Amortization Trajectory</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result?.schedule}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="month" hide />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1000}k`} />
                  <Tooltip contentStyle={{ backgroundColor: '#101018', border: 'none', borderRadius: '12px' }} />
                  <Line type="monotone" dataKey="balance" stroke="#6366f1" strokeWidth={2} dot={false} name="Remaining Balance" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Schedule Table */}
          <div className="glass-card">
            <h3 className="text-sm font-bold opacity-40 uppercase tracking-widest mb-6">Payment Schedule</h3>
            <div className="scroll-container">
              <table className="emi-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {result?.schedule.map((row) => (
                    <tr key={row.month}>
                      <td className="text-white/40">{row.month}</td>
                      <td className="text-emerald-400">{fmt(row.principal)}</td>
                      <td className="text-rose-400">{fmt(row.interest)}</td>
                      <td className="font-bold">{fmt(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}