import test from "node:test";
import assert from "node:assert/strict";
import { nextPiggyReminderDate, upcomingPiggyReminderDates, upcomingMonthlyReminderDates } from "./reminder-dates.ts";

test("weekly reminder returns today when selected weekday is today", () => {
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "weekly", 6), "2026-12-12");
});

test("weekly reminder rolls forward to the next selected weekday", () => {
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "weekly", 1), "2026-12-14");
});

test("monthly reminder uses this month when the selected day is today or later", () => {
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "monthly", 20), "2026-12-20");
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "monthly", 12), "2026-12-12");
});

test("monthly reminder rolls into next month after its day passed", () => {
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 13), "monthly", 12), "2027-01-12");
});

test("invalid reminder days are rejected", () => {
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "weekly", 7), null);
  assert.equal(nextPiggyReminderDate(new Date(2026, 11, 12), "monthly", 29), null);
});


test("weekly piggy reminders build a twelve-week horizon", () => {
  assert.deepEqual(
    upcomingPiggyReminderDates(new Date(2026, 11, 12), "weekly", 6, 3),
    ["2026-12-12", "2026-12-19", "2026-12-26"],
  );
});

test("monthly piggy reminders build a stable monthly horizon", () => {
  assert.deepEqual(
    upcomingPiggyReminderDates(new Date(2026, 11, 13), "monthly", 12, 3),
    ["2027-01-12", "2027-02-12", "2027-03-12"],
  );
});

test("piggy reminder horizon rejects invalid counts", () => {
  assert.deepEqual(upcomingPiggyReminderDates(new Date(2026, 11, 12), "weekly", 6, 0), []);
  assert.deepEqual(upcomingPiggyReminderDates(new Date(2026, 11, 12), "weekly", 6, 25), []);
});


test("monthly target reminder sends a catch-up today when the goal is still open", () => {
  assert.deepEqual(
    upcomingMonthlyReminderDates(new Date(2026, 11, 12), 5, false, 3),
    ["2026-12-12", "2027-01-05", "2027-02-05"],
  );
});

test("monthly target reminder skips the current cycle when its goal is met", () => {
  assert.deepEqual(
    upcomingMonthlyReminderDates(new Date(2026, 11, 12), 5, true, 3),
    ["2027-01-05", "2027-02-05", "2027-03-05"],
  );
});

test("monthly target reminder uses the selected future day in the current month", () => {
  assert.deepEqual(
    upcomingMonthlyReminderDates(new Date(2026, 11, 12), 20, false, 2),
    ["2026-12-20", "2027-01-20"],
  );
});
