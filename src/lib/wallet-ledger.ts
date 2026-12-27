export type WalletEntry = {
  id: string;
  date: string;
  kind: "income" | "expense" | "transfer-out";
  amount: number;
  note: string;
};

export type WalletMonthSummary = {
  openingBalance: number;
  income: number;
  expenses: number;
  transfersOut: number;
  closingBalance: number;
};

export function walletBalance(entries: readonly WalletEntry[], openingBalance = 0): number {
  return entries.reduce((balance, entry) => {
    if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) return balance;
    if (entry.kind === "income") return balance + entry.amount;
    return balance - entry.amount;
  }, openingBalance);
}

export function summarizeWalletMonth(
  entries: readonly WalletEntry[],
  month: string,
  openingBalance = 0,
): WalletMonthSummary {
  const before = entries.filter((entry) => entry.date.slice(0, 7) < month);
  const current = entries.filter((entry) => entry.date.slice(0, 7) === month);
  const opening = walletBalance(before, openingBalance);
  const income = current.filter((entry) => entry.kind === "income").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = current.filter((entry) => entry.kind === "expense").reduce((sum, entry) => sum + entry.amount, 0);
  const transfersOut = current.filter((entry) => entry.kind === "transfer-out").reduce((sum, entry) => sum + entry.amount, 0);
  return {
    openingBalance: opening,
    income,
    expenses,
    transfersOut,
    closingBalance: opening + income - expenses - transfersOut,
  };
}
