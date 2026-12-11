import test from "node:test";
import assert from "node:assert/strict";
import { effectiveTransactionDate, getCheckinStreak, simulateDailyInterest, type DailyInterestSettings } from "./market-tools.ts";

test("deposits are effective on the next working day", () => {
  const tx = (date: string) => ({ id: date, date, kind: "deposit" as const, amount: 100, note: "" });
  assert.equal(effectiveTransactionDate(tx("2026-12-14")), "2026-12-15"); // Monday
  assert.equal(effectiveTransactionDate(tx("2026-12-17")), "2026-12-18"); // Thursday
  assert.equal(effectiveTransactionDate(tx("2026-12-18")), "2026-12-21"); // Friday
  assert.equal(effectiveTransactionDate(tx("2026-12-20")), "2026-12-21"); // Sunday
  assert.equal(effectiveTransactionDate(tx("2026-12-18"), ["2026-12-21"]), "2026-12-22");
});

test("daily interest compounds and credits weekend earnings on Monday", () => {
  const config: DailyInterestSettings = {
    initialBalance: 1000, annualRate: 36.5, startDate: "2026-12-18",
    transactions: [], holidays: [],
  };
  const result = simulateDailyInterest(config, "2026-12-21");
  assert.equal(result.rows.length, 4);
  assert.equal(result.rows[0].interest, 1);
  assert.ok(result.rows[1].interest > result.rows[0].interest);
  assert.ok(result.rows[2].interest > result.rows[1].interest);
  assert.ok(result.rows[3].closingBalance > 1004.005);
  assert.ok(result.balance > 1004.005);
});

test("check-in streak counts consecutive local calendar dates", () => {
  const records = ["2026-12-09", "2026-12-10", "2026-12-11"].map(date => ({ date, note: "" }));
  assert.equal(getCheckinStreak(records, "2026-12-11"), 3);
  assert.equal(getCheckinStreak(records, "2026-12-12"), 3);
  assert.equal(getCheckinStreak(records.slice(1), "2026-12-12"), 2);
});
