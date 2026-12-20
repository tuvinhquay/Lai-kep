import test from "node:test";
import assert from "node:assert/strict";
import { estimatePassiveIncome } from "./savings-goals.ts";
import type { Deposit } from "./interest.ts";

const today = new Date(2026, 11, 20);
const base: Deposit = {
  id: "d1",
  amount: 1_000_000,
  date: "2026-12-20",
  bankId: "bank",
  bankName: "Ngân hàng A",
  annualRate: 12,
  note: "",
  termMonths: 1,
};

test("estimates one-day and one-month interest from the saved deposit contract", () => {
  const result = estimatePassiveIncome([base], today);
  assert.ok(result.daily > 0);
  assert.equal(Math.round(result.monthly), 10_000);
  assert.equal(Math.round(result.yearly), 10_000);
  assert.equal(result.currentPrincipal, 1_000_000);
});

test("does not count future scheduled deposits as current passive income", () => {
  const future = { ...base, date: "2027-01-20" };
  const result = estimatePassiveIncome([future], today);
  assert.equal(result.daily, 0);
  assert.equal(result.monthly, 0);
  assert.equal(result.currentTotal, 0);
});

test("does not forecast interest after a term deposit has matured", () => {
  const matured = { ...base, date: "2026-10-20", termMonths: 1 };
  const result = estimatePassiveIncome([matured], today);
  assert.equal(result.daily, 0);
  assert.equal(result.monthly, 0);
  assert.equal(result.yearly, 0);
});
