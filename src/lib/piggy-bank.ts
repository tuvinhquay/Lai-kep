import type { WalletAccount } from "@/lib/wallet-ledger";

export type PiggyEntry = {
  id: string;
  kind: "add" | "transfer";
  date: string;
  amount: number;
  note: string;
  sourceAccount?: WalletAccount;
  linkedDepositId?: string;
  /** Paired local-wallet transfer ID, used to keep both ledgers consistent. */
  linkedWalletEntryId?: string;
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

export function piggyBalanceBySource(entries: readonly PiggyEntry[], source: WalletAccount): number {
  return entries.reduce((balance, entry) => {
    const location = entry.sourceAccount ?? "Hộp đựng";
    if (location !== source || !Number.isSafeInteger(entry.amount) || entry.amount <= 0) return balance;
    return balance + (entry.kind === "add" ? entry.amount : -entry.amount);
  }, 0);
}

export function canTransferFromPiggy(entries: readonly PiggyEntry[], amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= summarizePiggy(entries).balance;
}

export function isValidPiggyEntryDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export type PiggyReminderFrequency = "daily" | "weekly" | "monthly";

export function isPiggyReminderDue(date: Date, frequency: PiggyReminderFrequency, day: number): boolean {
  if (frequency === "daily") return true;
  if (!Number.isInteger(day)) return false;
  return frequency === "weekly"
    ? day >= 0 && day <= 6 && date.getDay() === day
    : day >= 1 && day <= 28 && date.getDate() === day;
}
