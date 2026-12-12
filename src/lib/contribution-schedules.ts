import { addDays, addMonths, addWeeks, addYears } from "date-fns";
import { formatDay, parseDay } from "./money.ts";

export type ContributionFrequency = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

export type ContributionSchedule = {
  id: string;
  name: string;
  amount: number;
  frequency: ContributionFrequency;
  startDate: string;
  endDate: string | null;
  bankId: string;
  bankName: string;
  annualRate: number;
  termMonths: number | null;
  renewalMode: "none" | "principal" | "principal-and-interest";
  active: boolean;
  /** Local reminder time in HH:mm; old records fall back to 09:00. */
  reminderTime?: string;
  completedDates: string[];
};

export const FREQUENCY_LABELS: Record<ContributionFrequency, string> = {
  daily: "Mỗi ngày",
  weekly: "Mỗi tuần",
  monthly: "Mỗi tháng",
  quarterly: "Mỗi quý",
  yearly: "Mỗi năm",
};

function occurrenceAt(schedule: ContributionSchedule, index: number): Date {
  const start = parseDay(schedule.startDate);
  switch (schedule.frequency) {
    case "daily": return addDays(start, index);
    case "weekly": return addWeeks(start, index);
    case "monthly": return addMonths(start, index);
    case "quarterly": return addMonths(start, index * 3);
    case "yearly": return addYears(start, index);
  }
}

/** First uncompleted recurrence, including overdue occurrences, then future ones. */
export function nextScheduleOccurrence(schedule: ContributionSchedule, today: Date): string | null {
  if (!schedule.active) return null;
  const todayKey = formatDay(today);
  const completed = new Set(schedule.completedDates ?? []);
  for (let index = 0; index < 10000; index += 1) {
    const date = formatDay(occurrenceAt(schedule, index));
    if (schedule.endDate && date > schedule.endDate) return null;
    if (!completed.has(date)) return date;
    if (date > todayKey && index > 0) return null;
  }
  return null;
}

/** One overdue occurrence plus a bounded horizon of upcoming reminders. */
export function upcomingScheduleOccurrences(
  schedule: ContributionSchedule,
  today: Date,
  futureLimit = 12,
): string[] {
  if (!schedule.active || !Number.isInteger(futureLimit) || futureLimit < 1) return [];
  const todayKey = formatDay(today);
  const completed = new Set(schedule.completedDates ?? []);
  let overdue: string | null = null;
  const upcoming: string[] = [];
  for (let index = 0; index < 10000; index += 1) {
    const date = formatDay(occurrenceAt(schedule, index));
    if (schedule.endDate && date > schedule.endDate) break;
    if (completed.has(date)) continue;
    if (date < todayKey) {
      if (overdue === null) overdue = date;
      continue;
    }
    upcoming.push(date);
    if (upcoming.length >= futureLimit) break;
  }
  return overdue ? [overdue, ...upcoming] : upcoming;
}

export function isScheduleDue(schedule: ContributionSchedule, today: Date): boolean {
  const next = nextScheduleOccurrence(schedule, today);
  return next !== null && next <= formatDay(today);
}
