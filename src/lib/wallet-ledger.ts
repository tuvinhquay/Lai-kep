export type WalletAccount = "ZaloPay" | "Hộp đựng" | "BIDV" | "Vietcombank" | "Agribank" | "MB Bank" | "Techcombank" | "ACB" | "Sacombank" | "TPBank" | "VPBank" | "Khác" | "Heo đất";

export const WALLET_ACCOUNTS: WalletAccount[] = [
  "ZaloPay", "Hộp đựng", "BIDV", "Vietcombank", "Agribank",
  "MB Bank", "Techcombank", "ACB", "Sacombank", "TPBank", "VPBank", "Khác", "Heo đất",
];

export type WalletEntry = {
  id: string;
  date: string;
  kind: "income" | "expense" | "transfer-out" | "reserve";
  amount: number;
  note: string;
  fromAccount?: WalletAccount;
  toAccount?: WalletAccount;
  category?: string;
};

export type WalletMonthSummary = {
  openingBalance: number;
  income: number;
  expenses: number;
  transfersOut: number;
  reserved: number;
  closingBalance: number;
};

function validAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0;
}

export function walletBalance(entries: readonly WalletEntry[], openingBalance = 0, openingDate = "0000-00"): number {
  return entries.reduce((balance, entry) => {
    if (!validAmount(entry.amount) || entry.date.slice(0, 7) < openingDate.slice(0, 7)) return balance;
    if (entry.kind === "income") return balance + entry.amount;
    if (entry.kind === "expense" || entry.kind === "transfer-out") return balance - entry.amount;
    return balance;
  }, openingBalance);
}

export function walletAvailableBalance(
  entries: readonly WalletEntry[],
  reservedAmount: number,
  openingBalance = 0,
  openingDate = "0000-00",
): number {
  return walletBalance(entries, openingBalance, openingDate) - Math.max(0, reservedAmount);
}

export function summarizeWalletMonth(
  entries: readonly WalletEntry[],
  month: string,
  openingBalance = 0,
  openingDate = "0000-00",
): WalletMonthSummary {
  const eligible = entries.filter((entry) => entry.date.slice(0, 7) >= openingDate.slice(0, 7));
  const before = eligible.filter((entry) => entry.date.slice(0, 7) < month);
  const current = eligible.filter((entry) => entry.date.slice(0, 7) === month);
  const opening = month < openingDate.slice(0, 7) ? 0 : walletBalance(before, openingBalance, openingDate);
  const sum = (kind: WalletEntry["kind"]) => current.filter((entry) => entry.kind === kind).reduce((total, entry) => total + (validAmount(entry.amount) ? entry.amount : 0), 0);
  const income = sum("income");
  const expenses = sum("expense");
  const transfersOut = sum("transfer-out");
  const reserved = sum("reserve");
  return {
    openingBalance: opening,
    income,
    expenses,
    transfersOut,
    reserved,
    closingBalance: opening + income - expenses - transfersOut,
  };
}
