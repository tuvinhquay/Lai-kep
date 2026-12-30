import test from "node:test";
import assert from "node:assert/strict";
import { parseStartingCapital, validateFutureIncomeInput } from "./future-income.ts";

test("clearing the starting-capital field means a zero starting balance", () => {
  assert.equal(parseStartingCapital(""), 0);
  assert.equal(parseStartingCapital("   "), 0);
});

test("starting capital accepts zero and formatted Vietnamese amounts", () => {
  assert.equal(parseStartingCapital("0"), 0);
  assert.equal(parseStartingCapital("12.500.000"), 12_500_000);
  assert.equal(parseStartingCapital("12,500,000"), 12_500_000);
});

test("starting capital rejects negative and malformed values", () => {
  assert.equal(parseStartingCapital("-1"), null);
  assert.equal(parseStartingCapital("abc"), null);
});

test("future-income plan accepts a zero starting balance", () => {
  assert.equal(validateFutureIncomeInput({
    target: 2_000_000,
    annualRate: 6.5,
    startingCapital: 0,
    monthlySaving: 100_000,
    annualIncrease: 10,
    years: 30,
  }), null);
});

test("future-income plan enforces a minimum annual rate of 0.01%", () => {
  assert.match(validateFutureIncomeInput({
    target: 2_000_000,
    annualRate: 0,
    startingCapital: 0,
    monthlySaving: 100_000,
    annualIncrease: 10,
    years: 30,
  }) ?? "", /0,01 đến 30/);
});
