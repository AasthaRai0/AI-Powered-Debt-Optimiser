import type { Debt, Strategy, OptimizationResult, EMIMonth } from '../types';

/** Monthly interest for a debt balance */
export function monthlyInterest(amount: number, annualRate: number): number {
  return (amount * annualRate) / 100 / 12;
}

/** Total minimum payment across all debts */
export function totalMinPayment(debts: Debt[]): number {
  return debts.reduce((s, d) => s + d.minimumPayment, 0);
}

/** Total outstanding balance */
export function totalBalance(debts: Debt[]): number {
  return debts.reduce((s, d) => s + d.amount, 0);
}

/** Sort debts by strategy */
function sortByStrategy(debts: Debt[], strategy: Strategy): Debt[] {
  const copy = [...debts];
  if (strategy === 'snowball') {
    copy.sort((a, b) => a.amount - b.amount);
  } else {
    copy.sort((a, b) => b.interestRate - a.interestRate);
  }
  return copy;
}

export function generateMonthlyData(debts, strategy = "avalanche") {
  let data = [];
  let month = 0;

  // clone debts (important)
  let tempDebts = debts.map(d => ({
    ...d,
    balance: d.amount
  }));

  // sorting
  if (strategy === "avalanche") {
    tempDebts.sort((a, b) => b.interestRate - a.interestRate);
  } else {
    tempDebts.sort((a, b) => a.balance - b.balance);
  }

  while (tempDebts.some(d => d.balance > 0) && month < 120) {
    month++;

    let totalBalance = 0;

    tempDebts.forEach(d => {
      if (d.balance <= 0) return;

      // interest
      d.balance += (d.balance * d.interestRate) / 100 / 12;

      // payment
      const payment = Math.min(d.minimumPayment || 0, d.balance);
      d.balance -= payment;

      totalBalance += d.balance;
    });

    data.push({
      month,
      balance: Math.max(0, Math.round(totalBalance))
    });
  }

  return data;
}

/**
 * Core simulation: given a list of debts and an extra monthly budget,
 * simulate month-by-month repayment using the chosen strategy.
 *
 * Returns month-by-month EMI breakdown and total interest paid.
 */
export function simulateRepayment(
  inputDebts: Debt[],
  extraBudget: number,
  strategy: Strategy,
  maxMonths = 600
): { months: EMIMonth[]; totalInterest: number } {
  if (!inputDebts.length) return { months: [], totalInterest: 0 };

  // Deep-copy debts
  let debts: (Debt & { remaining: number })[] = inputDebts.map((d) => ({
    ...d,
    remaining: d.amount,
  }));

  const sorted = sortByStrategy(debts, strategy);
  const priorityIds = sorted.map((d) => d.id);

  const months: EMIMonth[] = [];
  let totalInterest = 0;
  let monthIndex = 0;

  while (debts.some((d) => d.remaining > 0.01) && monthIndex < maxMonths) {
    monthIndex++;
    const date = new Date();
    date.setMonth(date.getMonth() + monthIndex);
    const label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

    // Step 1: accrue interest on each debt
    let monthInterest = 0;
    debts.forEach((d) => {
      if (d.remaining > 0.01) {
        const interest = monthlyInterest(d.remaining, d.interestRate);
        d.remaining += interest;
        monthInterest += interest;
      }
    });
    totalInterest += monthInterest;

    // Step 2: pay minimums on all active debts
    let availableExtra = extraBudget;
    let totalPaid = 0;
    const breakdown: EMIMonth['breakdown'] = [];

    // first pass – minimums
    debts.forEach((d) => {
      if (d.remaining > 0.01) {
        const payment = Math.min(d.minimumPayment, d.remaining);
        d.remaining -= payment;
        totalPaid += payment;
      }
    });

    // second pass – funnel extra budget to priority debt
    for (const pid of priorityIds) {
      if (availableExtra <= 0) break;
      const d = debts.find((x) => x.id === pid && x.remaining > 0.01);
      if (!d) continue;
      const extra = Math.min(availableExtra, d.remaining);
      d.remaining -= extra;
      availableExtra -= extra;
      totalPaid += extra;
    }

    // if any debt hits 0, its freed minimum rolls into next month via extraBudget (already handled – freed debts just stop getting minimums)
    debts.forEach((d) => { if (d.remaining < 0.01) d.remaining = 0; });

    breakdown.push(
      ...debts.map((d) => ({
        debtId: d.id,
        name: d.name,
        balance: Math.max(0, d.remaining),
        payment: 0, 
        interest: 0,
      }))
    );

    months.push({
      month: monthIndex,
      label,
      totalBalance: debts.reduce((s, d) => s + d.remaining, 0),
      totalPayment: totalPaid,
      totalInterest: monthInterest,
      breakdown,
    });
  }

  return { months, totalInterest };
}

/** Full optimization result for one strategy */
export function optimizeDebts(
  debts: Debt[],
  extraBudget: number,
  strategy: Strategy
): OptimizationResult {
  if (!debts.length) {
    return {
      strategy,
      repaymentOrder: [],
      monthsToFreedom: 0,
      totalInterestPaid: 0,
      totalInterestSaved: 0,
      monthlyEMIDistribution: [],
      debtFreeDate: new Date(),
    };
  }

  const { months, totalInterest } = simulateRepayment(debts, extraBudget, strategy);

  // Baseline (no extra budget, just minimums)
  const { totalInterest: baselineInterest } = simulateRepayment(debts, 0, strategy);

  const sorted = sortByStrategy(debts, strategy);
  const repaymentOrder = sorted.map((d, i) => ({
    debtId: d.id,
    debtName: d.name,
    paymentAmount: d.minimumPayment,
    order: i + 1,
  }));

  const freeDate = new Date();
  freeDate.setMonth(freeDate.getMonth() + months.length);

  return {
    strategy,
    repaymentOrder,
    monthsToFreedom: months.length,
    totalInterestPaid: totalInterest,
    totalInterestSaved: Math.max(0, baselineInterest - totalInterest),
    monthlyEMIDistribution: months,
    debtFreeDate: freeDate,
  };
}

/** Auto-select best strategy based on interest savings */
export function recommendStrategy(debts: Debt[], extraBudget: number): Strategy {
  if (!debts.length) return 'avalanche';
  const snowball = optimizeDebts(debts, extraBudget, 'snowball');
  const avalanche = optimizeDebts(debts, extraBudget, 'avalanche');
  // avalanche saves more interest; snowball pays off debts faster psychologically
  return avalanche.totalInterestPaid <= snowball.totalInterestPaid ? 'avalanche' : 'snowball';
}

/** Estimate credit score band based on DTI and utilisation */
export function estimateCreditScore(
  totalDebt: number,
  totalCredit: number,
  monthlyIncome: number,
  missedPayments: number = 0
): { score: number; band: string; color: string } {
  let score = 750;
  const utilization = totalCredit > 0 ? totalDebt / totalCredit : 0;
  const dti = monthlyIncome > 0 ? (totalDebt / 12) / monthlyIncome : 0;

  if (utilization > 0.9) score -= 120;
  else if (utilization > 0.7) score -= 80;
  else if (utilization > 0.5) score -= 40;
  else if (utilization > 0.3) score -= 20;

  if (dti > 0.5) score -= 60;
  else if (dti > 0.35) score -= 30;

  score -= missedPayments * 50;
  score = Math.max(300, Math.min(850, score));

  let band = 'Exceptional';
  let color = '#10b981';
  if (score < 580) { band = 'Poor'; color = '#f43f5e'; }
  else if (score < 670) { band = 'Fair'; color = '#f59e0b'; }
  else if (score < 740) { band = 'Good'; color = '#06b6d4'; }
  else if (score < 800) { band = 'Very Good'; color = '#6366f1'; }

  return { score, band, color };
}

/** Format currency */
export function fmt(n: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

/** Format months into human-readable */
export function fmtMonths(months: number): string {
  if (months <= 0) return '—';
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y}y`);
  if (m) parts.push(`${m}m`);
  return parts.join(' ') || '< 1m';
}

export const DEBT_COLORS: Record<string, string> = {
  'Credit Card':  '#f43f5e',
  'Student Loan': '#6366f1',
  'Mortgage':     '#10b981',
  'Auto Loan':    '#f59e0b',
  'Personal Loan':'#8b5cf6',
  'Medical':      '#06b6d4',
  'Other':        '#94a3b8',
};

export function simulateMonthlyPlan(debts, extraPayment = 0) {
  let month = 0;
  let schedule = [];

  let debtsCopy = debts.map(d => ({ ...d }));

  while (debtsCopy.some(d => d.amount > 0)) {
    month++;

    let totalPayment = 0;

    debtsCopy.forEach(d => {
      if (d.amount <= 0) return;

      // Interest add
      const monthlyInterest = (d.amount * d.interestRate) / 100 / 12;
      d.amount += monthlyInterest;

      // Payment
      let payment = d.minimumPayment;
      d.amount -= payment;

      totalPayment += payment;
    });

    // Extra payment (highest interest pe)
    const target = debtsCopy
      .filter(d => d.amount > 0)
      .sort((a, b) => b.interestRate - a.interestRate)[0];

    if (target) {
      target.amount -= extraPayment;
      totalPayment += extraPayment;
    }

    schedule.push({
      month,
      debts: debtsCopy.map(d => ({
        name: d.name,
        remaining: Math.max(0, d.amount)
      })),
      totalPayment
    });

    if (month > 600) break; // safety
  }

  return schedule;
}