export type CashflowKind = "income" | "expense" | "saving";
export type CashflowFrequency = "once" | "monthly";

export type CashflowEntry = {
  id: string;
  title: string;
  kind: CashflowKind;
  amount: number;
  category: string;
  startDate: string;
  frequency: CashflowFrequency;
  /** YYYY-MM-DD; inclusive and used only for monthly entries. */
  endDate?: string | null;
};

export type MonthlyCashflow = {
  key: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
  surplus: number;
  openingReserve: number;
  closingReserve: number;
  entries: CashflowEntry[];
};

export function isValidCashflowDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validateCashflowEntry(entry: Omit<CashflowEntry, "id">): string | null {
  if (!entry.title.trim()) return "Hãy nhập tên khoản thu hoặc chi.";
  if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) return "Số tiền phải là số nguyên dương.";
  if (!isValidCashflowDate(entry.startDate)) return "Ngày bắt đầu không hợp lệ.";
  if (entry.frequency === "monthly" && entry.endDate && (!isValidCashflowDate(entry.endDate) || entry.endDate < entry.startDate)) {
    return "Ngày kết thúc phải hợp lệ và không trước ngày bắt đầu.";
  }
  if (!["income", "expense", "saving"].includes(entry.kind)) return "Loại khoản tiền không hợp lệ.";
  if (!["once", "monthly"].includes(entry.frequency)) return "Chu kỳ không hợp lệ.";
  return null;
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
}

function appliesInMonth(entry: CashflowEntry, key: string): boolean {
  const startMonth = entry.startDate.slice(0, 7);
  if (entry.frequency === "once") return startMonth === key;
  if (key < startMonth) return false;
  return !entry.endDate || key <= entry.endDate.slice(0, 7);
}

/** Forecasts monthly income, expenses and planned savings; savings are separated from consumption. */
export function forecastMonthlyCashflow(
  entries: CashflowEntry[],
  startingReserve: number,
  from: Date,
  months = 12,
): MonthlyCashflow[] {
  if (!Number.isSafeInteger(startingReserve) || startingReserve < 0) throw new Error("Tiền dự trữ ban đầu phải là số nguyên không âm.");
  if (!Number.isInteger(months) || months < 1 || months > 60) throw new Error("Khoảng dự báo phải từ 1 đến 60 tháng.");

  const first = new Date(from.getFullYear(), from.getMonth(), 1);
  let reserve = startingReserve;
  const rows: MonthlyCashflow[] = [];

  for (let offset = 0; offset < months; offset += 1) {
    const date = new Date(first.getFullYear(), first.getMonth() + offset, 1);
    const key = monthKey(date);
    const applicable = entries.filter((entry) => appliesInMonth(entry, key));
    const income = applicable.filter((entry) => entry.kind === "income").reduce((sum, entry) => sum + entry.amount, 0);
    const expenses = applicable.filter((entry) => entry.kind === "expense").reduce((sum, entry) => sum + entry.amount, 0);
    const savings = applicable.filter((entry) => entry.kind === "saving").reduce((sum, entry) => sum + entry.amount, 0);
    const surplus = income - expenses - savings;
    const openingReserve = reserve;
    reserve += surplus;
    rows.push({
      key,
      label: monthLabel(key),
      income,
      expenses,
      savings,
      surplus,
      openingReserve,
      closingReserve: reserve,
      entries: applicable,
    });
  }
  return rows;
}
