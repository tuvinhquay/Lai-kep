import { addMonths } from "date-fns";
import type { Deposit } from "@/lib/interest";
import { accrue, summarize } from "@/lib/interest";
import { parseDay, startOfDay } from "@/lib/money";

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string | null;
  createdAt: string;
};

export const DEFAULT_SAVINGS_GOALS: SavingsGoal[] = [
  { id: "goal-10m", name: "Mục tiêu 1", targetAmount: 10_000_000, targetDate: null, createdAt: "2026-12-20" },
  { id: "goal-20m", name: "Mục tiêu 2", targetAmount: 20_000_000, targetDate: null, createdAt: "2026-12-20" },
  { id: "goal-30m", name: "Mục tiêu 3", targetAmount: 30_000_000, targetDate: null, createdAt: "2026-12-20" },
];

function dayAfter(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return startOfDay(next);
}

/** Project incremental interest using the app's existing contract accrual formula. */
function interestBetween(deposit: Deposit, from: Date, to: Date): number {
  const start = startOfDay(parseDay(deposit.date));
  if (start.getTime() > from.getTime()) return 0;
  const maturity = deposit.termMonths && deposit.termMonths > 0
    ? startOfDay(addMonths(start, deposit.termMonths))
    : null;
  if (maturity && maturity.getTime() <= from.getTime()) return 0;
  const end = maturity && maturity.getTime() < to.getTime() ? maturity : to;
  if (end.getTime() <= from.getTime()) return 0;
  const accruedAtStart = accrue(deposit.amount, deposit.annualRate, start, from).interest;
  const accruedAtEnd = accrue(deposit.amount, deposit.annualRate, start, end).interest;
  return Math.max(0, accruedAtEnd - accruedAtStart);
}

export type PassiveIncomeEstimate = {
  daily: number;
  monthly: number;
  yearly: number;
  currentPrincipal: number;
  currentInterest: number;
  currentTotal: number;
};

export function estimatePassiveIncome(deposits: Deposit[], today: Date): PassiveIncomeEstimate {
  const now = startOfDay(today);
  const current = summarize(deposits, now);
  const tomorrow = dayAfter(now, 1);
  const nextMonth = startOfDay(addMonths(now, 1));
  const nextYear = dayAfter(now, 365);
  const active = deposits.filter((deposit) => {
    if (startOfDay(parseDay(deposit.date)).getTime() > now.getTime()) return false;
    if (deposit.termMonths && deposit.termMonths > 0) {
      return startOfDay(addMonths(parseDay(deposit.date), deposit.termMonths)).getTime() > now.getTime();
    }
    return true;
  });
  const sum = (end: Date) => active.reduce((total, deposit) => total + interestBetween(deposit, now, end), 0);
  return {
    daily: sum(tomorrow),
    monthly: sum(nextMonth),
    yearly: sum(nextYear),
    currentPrincipal: current.deposited,
    currentInterest: current.interest,
    currentTotal: current.total,
  };
}

export function monthsRemaining(from: Date, targetDate: string): number {
  const start = startOfDay(from);
  const end = startOfDay(parseDay(targetDate));
  if (end.getTime() <= start.getTime()) return 0;
  const years = end.getFullYear() - start.getFullYear();
  const months = years * 12 + end.getMonth() - start.getMonth();
  const candidate = addMonths(start, months);
  return candidate.getTime() < end.getTime() ? months + 1 : Math.max(1, months);
}
