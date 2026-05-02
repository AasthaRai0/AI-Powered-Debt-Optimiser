export interface Debt {
  id: string;
  name: string;
  amount: number;
  originalAmount: number;
  interestRate: number; // annual %
  minimumPayment: number;
  dueDate: string; // YYYY-MM-DD
  category: DebtCategory;
  color?: string;
}

export type DebtCategory =
  | 'Credit Card'
  | 'Student Loan'
  | 'Mortgage'
  | 'Auto Loan'
  | 'Personal Loan'
  | 'Medical'
  | 'Other';

export type Strategy = 'snowball' | 'avalanche';

export interface Budget {
  monthlyIncome: number;
  monthlyExpenses: number;
}

export interface RepaymentStep {
  debtId: string;
  debtName: string;
  paymentAmount: number;
  order: number;
}

export interface OptimizationResult {
  strategy: Strategy;
  repaymentOrder: RepaymentStep[];
  monthsToFreedom: number;
  totalInterestPaid: number;
  totalInterestSaved: number;
  monthlyEMIDistribution: EMIMonth[];
  debtFreeDate: Date;
}

export interface EMIMonth {
  month: number;
  label: string;
  totalBalance: number;
  totalPayment: number;
  totalInterest: number;
  breakdown: { debtId: string; name: string; balance: number; payment: number; interest: number }[];
}

export interface ChartDataPoint {
  month: string;
  snowball: number;
  avalanche: number;
  baseline: number;
}

export interface InsightItem {
  type: 'warning' | 'success' | 'info' | 'tip';
  title: string;
  body: string;
}

export type Page = 'overview' | 'debts' | 'optimizer' | 'analytics' | 'budget' | 'emi';
