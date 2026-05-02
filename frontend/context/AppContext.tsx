import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import type { Debt, Budget, Strategy, OptimizationResult, Page } from '../types';
import { optimizeDebts, recommendStrategy, totalMinPayment } from '../utils/financialEngine';
import { simulateMonthlyPlan } from '../utils/financialEngine';
import api from '../src/api';
import axios from "axios";

interface User {
  _id: string;
  name: string;
  email: string;
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  debts: Debt[];
  budget: Budget;
  strategy: Strategy;
  activePage: Page;
  snowballResult: OptimizationResult | null;
  avalancheResult: OptimizationResult | null;
  recommendedStrategy: Strategy;
  availableBudget: number;
  extraBudget: number;
  addDebt: (debt: Omit<Debt, 'id' | 'originalAmount'>) => Promise<void>;
  updateDebt: (id: string, debt: Partial<Debt>) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  setBudget: (b: Budget) => Promise<void>;
  setStrategy: (s: Strategy) => void;
  setActivePage: (p: Page) => void;
  logout: () => void;
  monthlySchedule: any[];
}

const AppContext = createContext<AppContextValue>(null!);


export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [debts, setDebts] = useState<Debt[]>([]);
  const [budget, setBudgetState] = useState<Budget>({ monthlyIncome: 0, monthlyExpenses: 0 });
  const [strategy, setStrategy] = useState<Strategy>('avalanche');
  const [activePage, setActivePage] = useState<Page>('overview');
  const [monthlySchedule, setMonthlySchedule] = useState<any[]>([]);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
          fetchData();
        } catch (error) {
          console.error("Auth failed:", error);
          localStorage.removeItem('token');
        }
      }
      setAuthLoading(false);
    };
    checkAuth();
  }, []);

  
  const fetchData = async () => {
    try {
      const [debtRes, budgetRes] = await Promise.all([
        api.get('/debts'),
        api.get('/budget')
      ]);
      setDebts(debtRes.data);
      setBudgetState(budgetRes.data);
    } catch (err) {
      console.error("Failed to fetch initial data", err);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setDebts([]);
    setBudgetState({ monthlyIncome: 0, monthlyExpenses: 0 });
  };

  const setBudget = async (b: Budget) => {
    try {
      const res = await api.put('/budget', b);
      setBudgetState(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const addDebt = async (debt) => {
  try {
    const token = localStorage.getItem("token");

    const res = await axios.post(
      "http://localhost:5000/api/debts",
      debt,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    setDebts(prev => [...prev, res.data]);

  } catch (err) {
    console.error(err);
  }
};

  const updateDebt = async (id: string, updates: Partial<Debt>) => {
    try {
      const res = await api.put(`/debts/${id}`, updates);
      setDebts(prev => prev.map(d => d.id === id ? res.data : d));
    } catch (e) {
      console.error(e);
    }
  };

  const deleteDebt = async (id: string) => {
    try {
      await api.delete(`/debts/${id}`);
      setDebts(prev => prev.filter(d => d.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const availableBudget = budget.monthlyIncome - budget.monthlyExpenses;
  const minPayments = useMemo(() => totalMinPayment(debts), [debts]);
  const extraBudget = Math.max(0, availableBudget - minPayments);

  const snowballResult = useMemo(
    () => (debts.length ? optimizeDebts(debts, extraBudget, 'snowball') : null),
    [debts, extraBudget]
  );
  const avalancheResult = useMemo(
    () => (debts.length ? optimizeDebts(debts, extraBudget, 'avalanche') : null),
    [debts, extraBudget]
  );
  const recommendedStrategy = useMemo(
    () => recommendStrategy(debts, extraBudget),
    [debts, extraBudget]
  );

  useEffect(() => {
  if (debts.length > 0) {
    const schedule = simulateMonthlyPlan(debts, extraBudget);
    setMonthlySchedule(schedule);
  }
}, [debts, extraBudget]);

useEffect(() => {
  if (debts.length > 0) {
    const schedule = simulateMonthlyPlan(debts, extraBudget);
    setMonthlySchedule(schedule);
  } else {
    setMonthlySchedule([]); // reset
  }
}, [debts, extraBudget]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        debts,
        budget,
        strategy,
        activePage,
        snowballResult,
        avalancheResult,
        recommendedStrategy,
        availableBudget,
        extraBudget,
        addDebt,
        updateDebt,
        deleteDebt,
        setBudget,
        setStrategy,
        setActivePage,
        logout,
        monthlySchedule,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
