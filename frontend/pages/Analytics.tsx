import { useMemo } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import { BarChart3, TrendingDown, PieChart as PieIcon, Flame, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fmt, DEBT_COLORS } from '../utils/financialEngine';
import '../styles/Analytics.css';

const GRID_COLOR = 'rgba(255,255,255,0.03)';
const TEXT_COLOR = 'rgba(255,255,255,0.3)';

export default function Analytics() {
  const { debts, snowballResult, avalancheResult } = useApp();

  // Data for the main reduction comparison chart
  const comparisonData = useMemo(() => {
    const snow = snowballResult?.monthlyEMIDistribution ?? [];
    const aval = avalancheResult?.monthlyEMIDistribution ?? [];
    const length = Math.max(snow.length, aval.length);
    
    return Array.from({ length: Math.min(length, 60) }, (_, i) => ({
  month: snow[i]?.label || `M${i+1}`,
  snowball: Math.round(snow[i]?.totalBalance || 0),
  avalanche: Math.round(aval[i]?.totalBalance || 0),
  }));
  }, [snowballResult, avalancheResult]);

  // Data for Interest Categories
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    debts.forEach(d => {
      map[d.category] = (map[d.category] || 0) + d.amount;
    });
    return Object.entries(map).map(([name, value]) => ({
      name,
      value:  Math.round(value),
      color: DEBT_COLORS[name] || '#6366f1'
    }));
  }, [debts]);

  if (debts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] opacity-40">
        <BarChart3 size={48} className="mb-4" />
        <p className="text-lg font-medium">Add debts to unlock AI Analytics</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <BarChart3 className="text-indigo-400" /> Strategic Analytics
        </h1>
        <p className="text-white/40 text-sm mt-1">AI-simulated debt free trajectories.</p>
      </div>

      {/* Main Trajectory Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <div className="chart-title-group">
            <div className="chart-icon-box bg-indigo-500/10 text-indigo-400">
              <TrendingDown size={18} />
            </div>
            <div>
              <h3 className="font-bold text-white">Payoff Trajectory</h3>
              <p className="text-[10px] text-white/30 uppercase tracking-widest">Snowball vs Avalanche</p>
            </div>
          </div>
        </div>
        
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={comparisonData}>
              <defs>
                <linearGradient id="colorSnow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorAval" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="month" stroke={TEXT_COLOR} fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke={TEXT_COLOR} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
              <Tooltip 
                formatter={(value) => `₹${Math.round(value)}`}
                contentStyle={{ backgroundColor: '#101018', border: '1px solid #222', borderRadius: '12px' }}
                itemStyle={{ fontSize: '12px' }}
              />
              <Area type="monotone" dataKey="snowball" stroke="#10b981" fillOpacity={1} fill="url(#colorSnow)" strokeWidth={2} name="Snowball Method" />
              <Area type="monotone" dataKey="avalanche" stroke="#6366f1" fillOpacity={1} fill="url(#colorAval)" strokeWidth={2} name="Avalanche Method" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="analytics-grid-2col">
        {/* Category Breakdown (Pie) */}
        <div className="chart-card">
          <h3 className="text-sm font-bold text-white/50 mb-6 uppercase tracking-widest flex items-center gap-2">
            <PieIcon size={14} /> Debt Distribution
          </h3>
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="h-[200px] w-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3 w-full">
              {categoryData.map((item, i) => (
                <div key={i} className="flex items-center justify-between group">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-white/40 group-hover:text-white/80 transition-colors">{item.name}</span>
                  </div>
                  <span className="text-xs font-bold text-white">{fmt(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interest Burn (Bar) */}
        <div className="chart-card">
          <h3 className="text-sm font-bold text-white/50 mb-6 uppercase tracking-widest flex items-center gap-2">
            <Flame size={14} className="text-rose-400" /> Monthly Interest Burn
          </h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                <XAxis dataKey="name" stroke={TEXT_COLOR} fontSize={8} tickLine={false} hide />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#101018', border: 'none' }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.color} opacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-white/20 mt-4 leading-relaxed">
            * This represents the amount of money going to interest vs. principal each month.
          </p>
        </div>
      </div>
    </div>
  );
}