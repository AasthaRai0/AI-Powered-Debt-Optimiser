import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Landing from "../components/Landing";
import Login from "../components/Login";
import Signup from "../components/Signup";
import { AppProvider, useApp } from '../context/AppContext';

import './index.css';
import Sidebar from '../components/Sidebar';
import Overview from '../pages/Overview';
import Debts from '../pages/Debts';
import Optimizer from '../pages/Optimizer';
import Analytics from '../pages/Analytics';
import Budget from '../pages/Budget';
import EMICalculator from '../pages/EMICalculator';

/* ===== PROTECTED ROUTE ===== */
interface ProtectedRouteProps {
  children: JSX.Element;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-dark-950 text-white">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

/* ===== DASHBOARD WRAPPER ===== */
function DashboardContent() {
  const { activePage } = useApp();

  const renderPage = () => {
    switch (activePage) {
      case 'overview':  return <Overview />;
      case 'debts':     return <Debts />;
      case 'optimizer': return <Optimizer />;
      case 'analytics': return <Analytics />;
      case 'budget':    return <Budget />;
      case 'emi':       return <EMICalculator />;
      default:          return <Overview />;
    }
  };

  return (
    <div className="flex min-h-screen bg-dark-950 text-white">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-30 px-8 py-4 flex items-center justify-between"
             style={{ background: 'rgba(10,10,20,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 rounded-full bg-gradient-to-b from-indigo-400 to-purple-400" />
            <span className="text-sm font-semibold text-white/80 capitalize">{activePage === 'emi' ? 'EMI Calculator' : activePage}</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-xs text-white/30 hidden md:block">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
            <div className="w-px h-4 bg-white/10 hidden md:block" />
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-semibold text-emerald-400">AI Active</span>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div className="p-8">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

/* ===== MAIN APP ROUTER ===== */
const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardContent />
              </ProtectedRoute>
            }
          />

          {/* Fallback - 404 handling */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
