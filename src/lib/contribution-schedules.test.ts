import assert from "node:assert/strict";
import test from "node:test";
import { nextScheduleOccurrence, isScheduleDue, type ContributionSchedule } from "./contribution-schedules.ts";

const schedule: ContributionSchedule = {
  id: "schedule-1",
  name: "Monthly",
  amount: 100_000,
  frequency: "monthly",
  startDate: "2026-01-31",
  endDate: null,
  bankId: "bank",
  bankName: "Bank",
  annualRate: 6,
  termMonths: 12,
  renewalMode: "none",
  active: true,
  completedDates: [],
};

test("monthly schedule preserves the original anchor day", () => {
  assert.equal(nextScheduleOccurrence(schedule, new Date(2026, 1, 1)), "2026-01-31");
  const done = { ...schedule, completedDates: ["2026-01-31", "2026-02-28"] };
  assert.equal(nextScheduleOccurrence(done, new Date(2026, 1, 28)), "2026-03-31");
});

test("schedule reports overdue occurrence as due and paused schedules have no occurrence", () => {
  assert.equal(isScheduleDue(schedule, new Date(2026, 1, 1)), true);
  assert.equal(nextScheduleOccurrence({ ...schedule, active: false }, new Date(2026, 1,1)), null);
});

test("quarterly schedule advances by three months", () => {
  const quarterly = { ...schedule, frequency: "quarterly" as const, startDate: "2026-01-10", completedDates: ["2026-01-10"] };
  assert.equal(nextScheduleOccurrence(quarterly, new Date(2026, 3, 1)), "2026-04-10");
});
