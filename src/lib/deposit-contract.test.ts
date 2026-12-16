import assert from "node:assert/strict";
import test from "node:test";
import { maturityDateFor, depositStatus, maturityProjection } from "./deposit-contract.ts";
import { valueDeposit, type Deposit } from "./interest.ts";

const sample: Deposit = {
  id: "term-1",
  amount: 10_000_000,
  date: "2026-01-31",
  bankId: "bank",
  bankName: "Bank",
  annualRate: 6,
  note: "",
  termMonths: 1,
  renewalMode: "principal-and-interest",
};

test("maturity date clamps month-end deposits to the end of February", () => {
  assert.equal(maturityDateFor(sample), "2026-02-28");
});

test("status changes from scheduled to active and matured", () => {
  assert.equal(depositStatus({ date: "2026-12-20", termMonths: 3 }, new Date(2026, 11, 2)), "scheduled");
  assert.equal(depositStatus({ date: "2026-11-01", termMonths: 3 }, new Date(2026, 11, 2)), "active");
  assert.equal(depositStatus({ date: "2026-01-01", termMonths: 6 }, new Date(2026, 11, 2)), "matured");
  assert.equal(depositStatus({ date: "2026-01-01", termMonths: null }, new Date(2026, 11, 2)), "no-term");
});

test("maturity projection returns principal and estimated interest", () => {
  const projection = maturityProjection(sample);
  assert.equal(projection?.maturityDate, "2026-02-28");
  assert.equal(projection?.principal, 10_000_000);
  assert.ok((projection?.estimatedInterest ?? 0) > 0);
  assert.ok((projection?.estimatedTotal ?? 0) > 10_000_000);
});

test("term deposit stops earning estimated interest after maturity", () => {
  const deposit: Deposit = { ...sample, date: "2026-01-31", termMonths: 1 };
  const onMaturity = valueDeposit(deposit, new Date(2026, 1, 28));
  const afterMaturity = valueDeposit(deposit, new Date(2026, 5, 1));
  assert.equal(afterMaturity.balance, onMaturity.balance);
  assert.equal(afterMaturity.interest, onMaturity.interest);
});

test("each 10,000đ deposit has its own 12-month maturity and interest", () => {
  const first: Deposit = {
    ...sample,
    id: "first",
    amount: 10_000,
    date: "2027-01-01",
    annualRate: 7,
    termMonths: 12,
  };
  const second: Deposit = {
    ...first,
    id: "second",
    date: "2027-01-02",
  };

  const firstProjection = maturityProjection(first);
  const secondProjection = maturityProjection(second);

  assert.equal(firstProjection?.maturityDate, "2028-01-01");
  assert.equal(secondProjection?.maturityDate, "2028-01-02");
  assert.equal(firstProjection?.principal, 10_000);
  assert.equal(secondProjection?.principal, 10_000);

  const expectedInterest = 10_000 * ((1 + 0.07 / 12) ** 12 - 1);
  assert.ok(Math.abs((firstProjection?.estimatedInterest ?? 0) - expectedInterest) < 0.0001);
  assert.ok(Math.abs((secondProjection?.estimatedInterest ?? 0) - expectedInterest) < 0.0001);
});
