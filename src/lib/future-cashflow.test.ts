import test from "node:test";
import assert from "node:assert/strict";
import { maturityCashflow, simulateDailyPlan } from "./future-cashflow.ts";

test("maturity cashflow groups only deposits maturing inside selected future window", () => {
  const deposits = [
    { id:"a", amount:10000, date:"2025-01-01", bankId:"x", bankName:"A", annualRate:6.5, note:"", termMonths:12 },
    { id:"b", amount:20000, date:"2025-12-01", bankId:"x", bankName:"B", annualRate:6.5, note:"", termMonths:12 },
    { id:"c", amount:30000, date:"2026-01-01", bankId:"x", bankName:"C", annualRate:6.5, note:"", termMonths:12 },
    { id:"d", amount:40000, date:"2026-12-01", bankId:"x", bankName:"D", annualRate:6.5, note:"", termMonths:12 },
  ];
  const rows = maturityCashflow(deposits, new Date(2026, 0, 1), 365);
  assert.deepEqual(rows.map(row=>row.date), ["2026-01-01", "2026-12-01", "2027-01-01"]);
  assert.equal(rows.reduce((sum,row)=>sum+row.count,0), 3);
  assert.ok(rows.every(row=>row.total > row.principal));
});

test("daily plan creates independent daily deposits and cash payouts at maturity", () => {
  const result = simulateDailyPlan({ dailyAmount:10000, annualRate:6.5, termMonths:12, startDate:"2026-01-01", maxYears:2, monthlyTarget:250000 });
  assert.equal(result.totalDeposited, 7300000);
  assert.equal(result.months[0].count, 31);
  assert.ok(result.months[0].total > result.months[0].principal);
  assert.ok(result.targetMonth);
});

test("daily plan rejects invalid inputs", () => {
  assert.throws(() => simulateDailyPlan({ dailyAmount:0, annualRate:6.5, termMonths:12, startDate:"2026-01-01", maxYears:2, monthlyTarget:0 }));
});
