import test from "node:test";
import assert from "node:assert/strict";
import { calculateCompoundInterest } from "./compound-interest.ts";

test("monthly compounding calculates principal growth", () => {
  const result = calculateCompoundInterest({ principal: 1000, monthlyContribution: 0, annualRatePercent: 12, months: 12, frequency: "monthly" });
  assert.ok(Math.abs(result.futureValue - 1000 * Math.pow(1.01, 12)) < 1e-8);
  assert.equal(result.principalPaid, 1000);
  assert.ok(result.interestEarned > 0);
});

test("monthly contributions are added at each month end", () => {
  const result = calculateCompoundInterest({ principal: 1000, monthlyContribution: 100, annualRatePercent: 12, months: 12, frequency: "monthly" });
  const expected = 1000 * Math.pow(1.01, 12) + Array.from({ length: 12 }, (_, index) => 100 * Math.pow(1.01, 11 - index)).reduce((sum, value) => sum + value, 0);
  assert.ok(Math.abs(result.futureValue - expected) < 1e-8);
  assert.equal(result.principalPaid, 2200);
});

test("daily and hourly compounding produce distinct estimates", () => {
  const base = { principal: 10000, monthlyContribution: 0, annualRatePercent: 8, months: 12 };
  const monthly = calculateCompoundInterest({ ...base, frequency: "monthly" });
  const daily = calculateCompoundInterest({ ...base, frequency: "daily" });
  const hourly = calculateCompoundInterest({ ...base, frequency: "hourly" });
  assert.ok(daily.futureValue > monthly.futureValue);
  assert.ok(hourly.futureValue > daily.futureValue);
});

test("invalid input is rejected, including fractional months and invalid frequency", () => {
  assert.throws(() => calculateCompoundInterest({ principal: -1, monthlyContribution: 0, annualRatePercent: 5, months: 12, frequency: "monthly" }));
  assert.throws(() => calculateCompoundInterest({ principal: 100, monthlyContribution: 0, annualRatePercent: 5, months: 1201, frequency: "daily" }));
  assert.throws(() => calculateCompoundInterest({ principal: 100, monthlyContribution: 0, annualRatePercent: 5, months: 1.5, frequency: "monthly" }));
  assert.throws(() => calculateCompoundInterest({ principal: 100, monthlyContribution: 0, annualRatePercent: 5, months: 12, frequency: "yearly" as never }));
});
