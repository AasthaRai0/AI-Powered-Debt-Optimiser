import React from 'react';
import {
  LayoutDashboard,
  CreditCard,
  Brain,
  BarChart3,
  Wallet,
  Calculator,
  TrendingDown,
  Zap,
  LogOut   // ✅ ADD THIS
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Page } from '../types';
import '../styles/Sidebar.css';

interface NavItem {
  id: Page;
  label: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview',  label: 'Overview',       icon: LayoutDashboard },
  { id: 'debts',     label: 'My Debts',        icon: CreditCard      },
  { id: 'optimizer', label: 'AI Optimizer',    icon: Brain           },
  { id: 'analytics', label: 'Analytics',       icon: BarChart3       },
  { id: 'budget',    label: 'Budget Planner',  icon: Wallet          },
  { id: 'emi',       label: 'EMI Calculator',  icon: Calculator      },
];

export default function Sidebar() {
  const { activePage, setActivePage, debts, logout } = useApp(); // ✅ GET logout

  return (
    <aside className="sidebar-wrapper">
      
      {/* Logo Section */}
      <div className="sidebar-logo-section">
        <div className="logo-container">
          <div className="logo-icon">
            <TrendingDown size={18} strokeWidth={2.5} />
          </div>
          <div>
            <div className="logo-text-main">DebtX</div>
            <div className="logo-text-sub">Your Personalised AI Debt Optimiser</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <p className="nav-section-title">Menu</p>
        
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <div className="nav-icon-box">
                <Icon size={18} />
              </div>
              <span className="nav-label">{item.label}</span>
              
              {item.id === 'debts' && debts.length > 0 && (
                <span style={{ 
                  marginLeft: 'auto', 
                  fontSize: '10px', 
                  background: isActive ? '#6366f1' : 'rgba(255,255,255,0.05)',
                  color: isActive ? 'white' : 'rgba(255,255,255,0.3)',
                  padding: '2px 6px',
                  borderRadius: '6px',
                  fontWeight: 800
                }}>
                  {debts.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* AI Status Panel */}
      <div className="ai-status-card">
        <div className="status-header">
          <Zap size={14} style={{ color: '#818cf8' }} strokeWidth={2.5} />
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#818cf8' }}>AI Engine Live</span>
          <div className="pulse-dot" style={{ marginLeft: 'auto' }} />
        </div>
        
        <p style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', lineHeight: '1.4', margin: '0 0 12px 0' }}>
          Real-time optimization sync active. Repayment paths calculated.
        </p>

        <div className="progress-group" style={{ marginBottom: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: 'rgba(255,255,255,0.2)', marginBottom: '4px' }}>
            <span>Sync Progress</span>
            <span>92%</span>
          </div>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: '92%' }} />
          </div>
        </div>
      </div>

      {/* 🔴 LOGOUT BUTTON */}
      <div style={{ marginTop: 'auto', padding: '16px' }}>
        <button
          onClick={logout}
          className="nav-item"
          style={{
            width: '100%',
            background: 'rgba(255,0,0,0.05)',
            color: '#f87171'
          }}
        >
          <div className="nav-icon-box">
            <LogOut size={18} />
          </div>
          <span className="nav-label">Logout</span>
        </button>
      </div>

    </aside>
  );
}