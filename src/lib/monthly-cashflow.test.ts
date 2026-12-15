import assert from "node:assert/strict";
import test from "node:test";
import { forecastMonthlyCashflow, isValidCashflowDate, validateCashflowEntry, type CashflowEntry } from "./monthly-cashflow.ts";

const entries: CashflowEntry[] = [
  { id: "salary", title: "Lương", kind: "income", amount: 15_000_000, category: "Lương", startDate: "2026-12-01", frequency: "monthly" },
  { id: "rent", title: "Tiền nhà", kind: "expense", amount: 3_000_000, category: "Nhà ở", startDate: "2026-12-01", frequency: "monthly" },
  { id: "food", title: "Ăn uống", kind: "expense", amount: 2_000_000, category: "Ăn uống", startDate: "2026-12-01", frequency: "monthly" },
  { id: "save", title: "Dành tiết kiệm", kind: "saving", amount: 4_000_000, category: "Tiết kiệm", startDate: "2026-12-01", frequency: "monthly" },
  { id: "repair", title: "Sửa xe một lần", kind: "expense", amount: 1_500_000, category: "Phát sinh", startDate: "2027-02-10", frequency: "once" },
];

test("monthly forecast separates spending from planned savings and carries reserve forward", () => {
  const rows = forecastMonthlyCashflow(entries, 5_000_000, new Date(2026, 11, 16), 3);
  assert.equal(rows[0].income, 15_000_000);
  assert.equal(rows[0].expenses, 5_000_000);
  assert.equal(rows[0].savings, 4_000_000);
  assert.equal(rows[0].surplus, 6_000_000);
  assert.equal(rows[0].closingReserve, 11_000_000);
  assert.equal(rows[1].closingReserve, 17_000_000);
  assert.equal(rows[2].expenses, 6_500_000);
  assert.equal(rows[2].surplus, 4_500_000);
  assert.equal(rows[2].closingReserve, 21_500_000);
});

test("one-time entries are counted only in their calendar month", () => {
  const rows = forecastMonthlyCashflow(entries, 0, new Date(2027, 0, 1), 3);
  assert.equal(rows[0].expenses, 5_000_000);
  assert.equal(rows[1].expenses, 6_500_000);
  assert.equal(rows[2].expenses, 5_000_000);
});

test("recurring entries can have an inclusive end month", () => {
  const limited = [{ ...entries[0], endDate: "2027-01-31" }];
  const rows = forecastMonthlyCashflow(limited, 0, new Date(2026, 11, 1), 3);
  assert.deepEqual(rows.map((row) => row.income), [15_000_000, 15_000_000, 0]);
});

test("invalid dates, amounts and reversed ranges are rejected", () => {
  assert.equal(isValidCashflowDate("2024-02-29"), true);
  assert.equal(isValidCashflowDate("2026-02-29"), false);
  assert.match(validateCashflowEntry({ title: "Lương", kind: "income", amount: 0, category: "Lương", startDate: "2026-12-01", frequency: "once" }) ?? "", /số tiền/i);
  assert.match(validateCashflowEntry({ title: "Khoản", kind: "expense", amount: 100, category: "Khác", startDate: "2026-12-01", frequency: "monthly", endDate: "2026-11-30" }) ?? "", /ngày kết thúc/i);
});

test("invalid reserve and forecast horizon are rejected", () => {
  assert.throws(() => forecastMonthlyCashflow(entries, -1, new Date(2026, 11, 1), 12));
  assert.throws(() => forecastMonthlyCashflow(entries, 0, new Date(2026, 11, 1), 0));
});
