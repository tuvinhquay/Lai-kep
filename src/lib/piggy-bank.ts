export type PiggyEntry = {
  id: string;
  kind: "add" | "transfer";
  date: string;
  amount: number;
  note: string;
  linkedDepositId?: string;
};

export type PiggySummary = {
  balance: number;
  totalAdded: number;
  totalTransferred: number;
};

export function summarizePiggy(entries: readonly PiggyEntry[]): PiggySummary {
  let totalAdded = 0;
  let totalTransferred = 0;
  for (const entry of entries) {
    if (!Number.isFinite(entry.amount) || entry.amount <= 0) continue;
    if (entry.kind === "add") totalAdded += entry.amount;
    else totalTransferred += entry.amount;
  }
  return {
    balance: Math.max(0, totalAdded - totalTransferred),
    totalAdded,
    totalTransferred,
  };
}

export function canTransferFromPiggy(entries: readonly PiggyEntry[], amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= summarizePiggy(entries).balance;
}

export type PiggyReminderFrequency = "daily" | "weekly" | "monthly";

export function isPiggyReminderDue(date: Date, frequency: PiggyReminderFrequency, day: number): boolean {
  if (frequency === "daily") return true;
  if (!Number.isInteger(day)) return false;
  return frequency === "weekly"
    ? day >= 0 && day <= 6 && date.getDay() === day
    : day >= 1 && day <= 28 && date.getDate() === day;
}
