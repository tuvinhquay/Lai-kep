import { addDays, addMonths, addYears, differenceInCalendarDays } from "date-fns";
import { accrue, type Deposit } from "./interest.ts";
import { formatDay, parseDay, startOfDay } from "./money.ts";
import { maturityDateFor, maturityProjection } from "./deposit-contract.ts";

export type MaturityCashflowRow = {
  date: string;
  count: number;
  principal: number;
  interest: number;
  total: number;
  deposits: Array<{ id: string; bankName: string; principal: number; interest: number; total: number }>;
};

export function maturityCashflow(deposits: Deposit[], today: Date, daysAhead: number): MaturityCashflowRow[] {
  const start = startOfDay(today);
  const end = addDays(start, daysAhead);
  const grouped = new Map<string, MaturityCashflowRow>();
  for (const deposit of deposits) {
    if (startOfDay(parseDay(deposit.date)).getTime() > start.getTime()) continue;
    const maturityDate = maturityDateFor(deposit);
    if (!maturityDate) continue;
    const maturity = parseDay(maturityDate);
    if (maturity.getTime() < start.getTime() || maturity.getTime() > end.getTime()) continue;
    const projection = maturityProjection(deposit);
    if (!projection) continue;
    const row = grouped.get(maturityDate) ?? { date: maturityDate, count: 0, principal: 0, interest: 0, total: 0, deposits: [] };
    row.count += 1;
    row.principal += projection.principal;
    row.interest += projection.estimatedInterest;
    row.total += projection.estimatedTotal;
    row.deposits.push({ id: deposit.id, bankName: deposit.bankName, principal: projection.principal, interest: projection.estimatedInterest, total: projection.estimatedTotal });
    grouped.set(maturityDate, row);
  }
  return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export type DailyPlanInput = {
  dailyAmount: number;
  annualRate: number;
  termMonths: number;
  startDate: string;
  maxYears: number;
  monthlyTarget: number;
};

export type DailyPlanMonth = {
  key: string;
  label: string;
  count: number;
  principal: number;
  interest: number;
  total: number;
};

export type DailyPlanResult = {
  months: DailyPlanMonth[];
  totalDeposited: number;
  totalInterest: number;
  totalPayout: number;
  targetMonth: string | null;
  targetYears: number | null;
  lastMaturityDate: string;
};

function monthKey(date: Date): string {
  return formatDay(date).slice(0, 7);
}

export function simulateDailyPlan(input: DailyPlanInput): DailyPlanResult {
  const { dailyAmount, annualRate, termMonths, startDate, maxYears, monthlyTarget } = input;
  if (!Number.isFinite(dailyAmount) || dailyAmount <= 0) throw new Error("Số tiền gửi mỗi ngày phải lớn hơn 0.");
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 30) throw new Error("Lãi suất phải từ 0 đến 30%/năm.");
  if (!Number.isInteger(termMonths) || termMonths < 1 || termMonths > 120) throw new Error("Kỳ hạn phải từ 1 đến 120 tháng.");
  if (!Number.isInteger(maxYears) || maxYears < 1 || maxYears > 50) throw new Error("Thời gian mô phỏng phải từ 1 đến 50 năm.");
  if (!Number.isFinite(monthlyTarget) || monthlyTarget < 0) throw new Error("Mục tiêu nhận mỗi tháng không hợp lệ.");

  const start = parseDay(startDate);
  if (formatDay(start) !== startDate) throw new Error("Ngày bắt đầu không hợp lệ.");
  const days = differenceInCalendarDays(addYears(start, maxYears), start);
  const grouped = new Map<string, DailyPlanMonth>();
  let totalDeposited = 0;
  let totalInterest = 0;
  let lastMaturity = start;
  for (let offset = 0; offset < days; offset += 1) {
    const depositDate = addDays(start, offset);
    const maturity = maturityDateFor({ date: formatDay(depositDate), termMonths });
    if (!maturity) continue;
    const maturityDay = parseDay(maturity);
    const accrual = accrue(dailyAmount, annualRate, depositDate, maturityDay);
    const key = monthKey(maturityDay);
    const month = grouped.get(key) ?? { key, label: key, count: 0, principal: 0, interest: 0, total: 0 };
    month.count += 1;
    month.principal += dailyAmount;
    month.interest += accrual.interest;
    month.total += accrual.balance;
    grouped.set(key, month);
    totalDeposited += dailyAmount;
    totalInterest += accrual.interest;
    if (maturityDay > lastMaturity) lastMaturity = maturityDay;
  }
  const months = [...grouped.values()].sort((a, b) => a.key.localeCompare(b.key));
  const targetIndex = monthlyTarget > 0 ? months.findIndex((month, index) => {\n    if (index + 2 >= months.length) return false;\n    const nextMonth = months[index + 1];\n    const thirdMonth = months[index + 2];\n    const firstDate = parseDay(month.key + "-01");\n    return month.total >= monthlyTarget\n      && nextMonth.total >= monthlyTarget\n      && thirdMonth.total >= monthlyTarget\n      && nextMonth.key === monthKey(addMonths(firstDate, 1))\n      && thirdMonth.key === monthKey(addMonths(firstDate, 2));\n  }) : -1;\n  const target = targetIndex >= 0 ? months[targetIndex] : undefined;
  return {
    months,
    totalDeposited,
    totalInterest,
    totalPayout: totalDeposited + totalInterest,
    targetMonth: target?.key ?? null,
    targetYears: target ? (parseDay(target.key + "-01").getTime() - start.getTime()) / (365.2425 * 86400000) : null,
    lastMaturityDate: formatDay(lastMaturity),
  };
}
