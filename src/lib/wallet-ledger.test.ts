import assert from "node:assert/strict";
import test from "node:test";
import { summarizeWalletMonth, walletBalance, type WalletEntry } from "./wallet-ledger.ts";

const entries: WalletEntry[] = [
  { id: "a", date: "2026-11-30", kind: "income", amount: 500_000, note: "salary" },
  { id: "b", date: "2026-12-02", kind: "expense", amount: 100_000, note: "phone" },
  { id: "c", date: "2026-12-05", kind: "transfer-out", amount: 200_000, note: "piggy" },
  { id: "d", date: "2026-12-08", kind: "income", amount: 50_000, note: "refund" },
];

test("wallet balance accounts for income, spending and internal transfers", () => {
  assert.equal(walletBalance(entries, 100_000), 350_000);
});
test("monthly report carries opening balance forward and separates transfers", () => {
  assert.deepEqual(summarizeWalletMonth(entries, "2026-12", 100_000), {
    openingBalance: 600_000,
    income: 50_000,
    expenses: 100_000,
    transfersOut: 200_000,
    reserved: 0,
    closingBalance: 350_000,
  });
});
