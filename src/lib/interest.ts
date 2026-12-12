import { addMonths, differenceInCalendarDays } from "date-fns";
import type { BankQuote } from "./banks.ts";
import { formatDay, parseDay, startOfDay } from "./money.ts";

export type Deposit = {
  id: string;
  amount: number;
  /** YYYY-MM-DD, ngày người dùng thực sự gửi hoặc dự định gửi. */
  date: string;
  bankId: string;
  bankName: string;
  /** %/năm ghi trên sổ, không đổi khi bảng ngân hàng được sửa sau này. */
  annualRate: number;
  note: string;
  /** Kỳ hạn tháng; null/undefined là khoản không kỳ hạn. */
  termMonths?: number | null;
  /** Cách xử lý khi đáo hạn; hiện chỉ lưu hướng dẫn người dùng. */
  renewalMode?: "none" | "principal" | "principal-and-interest";
};

export type Settings = {
  defaultRate: number;
  /** 1–28 để tháng nào cũng có ngày này. */
  reminderDay: number;
  reminderTime?: string;
  monthlyTarget: number;
  /** Maximum per-entry amount Đôla may record in the piggy bank without a confirmation. 0 means always confirm. */
  dolaAutoWriteLimitVnd?: number;
};

export const defaultSettings: Settings = {
  defaultRate: 6.6,
  reminderDay: 5,
  reminderTime: "09:00",
  monthlyTarget: 2_000_000,
  dolaAutoWriteLimitVnd: 0,
};

export type Accrual = {
  balance: number;
  interest: number;
  fullMonths: number;
  stubDays: number;
};

/**
 * Lãi kép hàng tháng.
 * Đủ một tháng kể từ ngày gửi thì lãi nhập gốc theo lãi suất năm / 12.
 * Ngày lẻ còn lại tính lãi đơn trên số dư mới: gốc × lãi năm × số ngày / 365.
 */
export function accrue(principal: number, annualPercent: number, from: Date, to: Date): Accrual {
  const start = startOfDay(from);
  const end = startOfDay(to);
  if (!(principal > 0) || end.getTime() <= start.getTime()) {
    return {
      balance: principal > 0 ? principal : 0,
      interest: 0,
      fullMonths: 0,
      stubDays: 0,
    };
  }

  const monthly = annualPercent / 100 / 12;
  let balance = principal;
  let fullMonths = 0;

  while (fullMonths < 1200) {
    const next = addMonths(start, fullMonths + 1);
    if (next.getTime() > end.getTime()) break;
    balance *= 1 + monthly;
    fullMonths += 1;
  }

  const cursor = addMonths(start, fullMonths);
  const stubDays = Math.max(0, differenceInCalendarDays(end, cursor));
  if (stubDays > 0 && annualPercent > 0) {
    balance *= 1 + (annualPercent / 100) * (stubDays / 365);
  }

  return {
    balance,
    interest: balance - principal,
    fullMonths,
    stubDays,
  };
}

export type ValuedDeposit = Deposit & Accrual & { scheduled: boolean };

export function valueDeposit(deposit: Deposit, asOf: Date): ValuedDeposit {
  const from = parseDay(deposit.date);
  const scheduled = startOfDay(from).getTime() > startOfDay(asOf).getTime();
  const maturity = deposit.termMonths && deposit.termMonths > 0
    ? addMonths(from, deposit.termMonths)
    : null;
  const accrualEnd = maturity && startOfDay(asOf).getTime() > startOfDay(maturity).getTime()
    ? maturity
    : asOf;
  const accrued = scheduled
    ? { balance: deposit.amount, interest: 0, fullMonths: 0, stubDays: 0 }
    : accrue(deposit.amount, deposit.annualRate, from, accrualEnd);
  return { ...deposit, ...accrued, scheduled };
}

export type Summary = {
  deposited: number;
  interest: number;
  total: number;
  scheduled: number;
  lines: ValuedDeposit[];
};

export function summarize(deposits: Deposit[], asOf: Date): Summary {
  const lines = deposits
    .map((deposit) => valueDeposit(deposit, asOf))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  let deposited = 0;
  let interest = 0;
  let scheduled = 0;
  for (const line of lines) {
    if (line.scheduled) scheduled += line.amount;
    else {
      deposited += line.amount;
      interest += line.interest;
    }
  }

  return { deposited, interest, total: deposited + interest, scheduled, lines };
}

export type ProjectionPoint = {
  key: string;
  label: string;
  recorded: number;
  ifRegular: number;
};

function monthKey(year: number, month: number): string {
  return `${year}-${month}`;
}

function depositsInMonth(deposits: Deposit[], year: number, month: number, asOf: Date): number {
  const end = startOfDay(asOf).getTime();
  return deposits.reduce((sum, deposit) => {
    const date = parseDay(deposit.date);
    if (date.getFullYear() !== year || date.getMonth() !== month) return sum;
    if (startOfDay(date).getTime() > end) return sum;
    return sum + deposit.amount;
  }, 0);
}

/** Phần còn thiếu so với mục tiêu, chỉ từ hôm nay trở đi — không bịa các tháng đã qua. */
export function plannedTopUps(deposits: Deposit[], settings: Settings, today: Date, asOf: Date): Deposit[] {
  if (!(settings.monthlyTarget > 0)) return [];
  const start = startOfDay(today);
  const end = startOfDay(asOf);
  const extras: Deposit[] = [];
  let year = start.getFullYear();
  let month = start.getMonth();

  for (let guard = 0; guard < 240; guard += 1) {
    if (new Date(year, month, 1).getTime() > new Date(end.getFullYear(), end.getMonth(), 1).getTime()) {
      break;
    }
    const reminder = new Date(year, month, settings.reminderDay);
    const isCurrent = year === start.getFullYear() && month === start.getMonth();
    const reminderPassed = isCurrent && reminder.getTime() < start.getTime();
    const when = reminderPassed ? start : reminder;
    const inRange = when.getTime() >= start.getTime() && when.getTime() <= end.getTime();
    if (inRange) {
      const already = depositsInMonth(deposits, year, month, end);
      const shortfall = Math.max(0, settings.monthlyTarget - already);
      if (shortfall > 0) {
        extras.push({
          id: `ke-hoach-${monthKey(year, month)}`,
          amount: shortfall,
          date: formatDay(when),
          bankId: "ke-hoach",
          bankName: "Gửi theo mục tiêu",
          annualRate: settings.defaultRate,
          note: "",
        });
      }
    }
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  return extras;
}

export function project(
  deposits: Deposit[],
  settings: Settings,
  today: Date,
  months = 12,
): ProjectionPoint[] {
  const start = startOfDay(today);
  const points: ProjectionPoint[] = [];
  for (let step = 0; step <= months; step += 1) {
    const asOf = step === 0 ? start : addMonths(start, step);
    const recorded = summarize(deposits, asOf).total;
    const withPlan = summarize([...deposits, ...plannedTopUps(deposits, settings, start, asOf)], asOf).total;
    points.push({
      key: formatDay(asOf),
      label: step === 0 ? "Nay" : `${step}`,
      recorded,
      ifRegular: withPlan,
    });
  }
  return points;
}

export type Reminder = {
  tone: "ok" | "soon" | "due";
  title: string;
  body: string;
  shouldPing: boolean;
};

export function reminderFor(deposits: Deposit[], settings: Settings, today: Date): Reminder {
  const start = startOfDay(today);
  const sent = depositsInMonth(deposits, start.getFullYear(), start.getMonth(), start);
  const target = settings.monthlyTarget;
  const day = settings.reminderDay;
  const reminder = new Date(start.getFullYear(), start.getMonth(), day);
  const next =
    start.getTime() <= reminder.getTime()
      ? reminder
      : new Date(start.getFullYear(), start.getMonth() + 1, day);
  const nextLabel = `ngày ${next.getDate()} tháng ${next.getMonth() + 1}`;

  if (target > 0 && sent >= target) {
    return {
      tone: "ok",
      title: "Tháng này đã gửi đủ mục tiêu",
      body: `Đã ghi ${sent.toLocaleString("vi-VN")} đ. Lần nhắc kế tiếp vào ${nextLabel}.`,
      shouldPing: false,
    };
  }

  if (target === 0 && sent > 0) {
    return {
      tone: "ok",
      title: "Tháng này đã có khoản gửi",
      body: `Đã ghi ${sent.toLocaleString("vi-VN")} đ. Bạn chưa đặt số tiền mục tiêu, nên app chỉ nhắc khi cả tháng chưa gửi.`,
      shouldPing: false,
    };
  }

  const missing = target > 0 ? target - sent : 0;
  const passed = start.getTime() > reminder.getTime();

  if (!passed) {
    const daysLeft = differenceInCalendarDays(reminder, start);
    const when = daysLeft === 0 ? "Hôm nay là ngày nhắc" : `Còn ${daysLeft} ngày tới ngày ${day}`;
    return {
      tone: "soon",
      title: when,
      body:
        target > 0
          ? `Mục tiêu tháng này ${target.toLocaleString("vi-VN")} đ. Đã gửi ${sent.toLocaleString("vi-VN")} đ, còn thiếu ${missing.toLocaleString("vi-VN")} đ.`
          : "Đặt số tiền muốn gửi mỗi tháng ở phần thông số nếu bạn muốn app nhắc đúng số.",
      shouldPing: false,
    };
  }

  return {
    tone: "due",
    title: "Đã qua ngày nhắc, tháng này chưa gửi đủ",
    body:
      target > 0
        ? `Ngày nhắc là ngày ${day}. Đã gửi ${sent.toLocaleString("vi-VN")} đ, còn thiếu ${missing.toLocaleString("vi-VN")} đ.`
        : `Ngày nhắc là ngày ${day}. Tháng này chưa thấy khoản gửi nào.`,
    shouldPing: true,
  };
}

export function bankRate(banks: BankQuote[], id: string, fallback: number): number {
  return banks.find((bank) => bank.id === id)?.rate12 ?? fallback;
}

export function describeAccrual(line: ValuedDeposit): string {
  if (line.scheduled) return "Chưa tới ngày gửi, chưa tính lãi.";
  if (line.fullMonths === 0 && line.stubDays === 0) return "Mới gửi, chưa phát sinh lãi.";
  const parts: string[] = [];
  if (line.fullMonths > 0) {
    parts.push(`đã cộng lãi vào tiền gửi sau ${line.fullMonths} tháng`);
  }
  if (line.stubDays > 0) parts.push(`đang tính thêm lãi cho ${line.stubDays} ngày`);
  return parts.join(", ");
}
