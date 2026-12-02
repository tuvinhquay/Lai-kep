import { addMonths } from "date-fns";
import { accrue, type Deposit } from "./interest.ts";
import { formatDay, parseDay, startOfDay } from "./money.ts";

export const TERM_OPTIONS = [
  { value: 1, label: "1 tháng" },
  { value: 3, label: "3 tháng" },
  { value: 6, label: "6 tháng" },
  { value: 9, label: "9 tháng" },
  { value: 12, label: "12 tháng" },
  { value: 18, label: "18 tháng" },
  { value: 24, label: "24 tháng" },
  { value: 36, label: "36 tháng" },
] as const;

export type RenewalMode = "none" | "principal" | "principal-and-interest";
export type DepositStatus = "scheduled" | "active" | "matured" | "no-term";

export function maturityDateFor(deposit: Pick<Deposit, "date" | "termMonths">): string | null {
  if (!deposit.termMonths || !Number.isInteger(deposit.termMonths) || deposit.termMonths < 1) {
    return null;
  }
  return formatDay(addMonths(parseDay(deposit.date), deposit.termMonths));
}

export function depositStatus(deposit: Pick<Deposit, "date" | "termMonths">, asOf: Date): DepositStatus {
  const today = startOfDay(asOf).getTime();
  if (startOfDay(parseDay(deposit.date)).getTime() > today) return "scheduled";
  const maturity = maturityDateFor(deposit);
  if (!maturity) return "no-term";
  return startOfDay(parseDay(maturity)).getTime() <= today ? "matured" : "active";
}

export function maturityProjection(deposit: Deposit) {
  const maturityDate = maturityDateFor(deposit);
  if (!maturityDate) return null;
  const result = accrue(deposit.amount, deposit.annualRate, parseDay(deposit.date), parseDay(maturityDate));
  return {
    maturityDate,
    principal: deposit.amount,
    estimatedInterest: result.interest,
    estimatedTotal: result.balance,
    fullMonths: result.fullMonths,
    stubDays: result.stubDays,
  };
}

export type SettlementAction = "settled" | "renewed-principal" | "renewed-principal-and-interest";

export type SettlementRecord = {
  id: string;
  sourceDepositId: string;
  bankName: string;
  originalDate: string;
  maturityDate: string;
  settledAt: string;
  principal: number;
  estimatedInterest: number;
  actualPayout: number;
  action: SettlementAction;
};
