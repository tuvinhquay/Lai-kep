import assert from "node:assert/strict";
import test from "node:test";
import { canTransferFromPiggy, isPiggyReminderDue, isValidPiggyEntryDate, summarizePiggy, type PiggyEntry } from "./piggy-bank.ts";

const entries: PiggyEntry[] = [
  { id: "1", kind: "add", date: "2026-12-01", amount: 5000, note: "" },
  { id: "2", kind: "add", date: "2026-12-02", amount: 3000, note: "" },
  { id: "3", kind: "transfer", date: "2026-12-03", amount: 2000, note: "Gửi ngân hàng" },
];

test("piggy ledger separates added, transferred and remaining balance", () => {
  assert.deepEqual(summarizePiggy(entries), { totalAdded: 8000, totalTransferred: 2000, balance: 6000 });
});
test("only whole positive VND transfers within balance are accepted", () => {
  assert.equal(canTransferFromPiggy(entries, 6000), true);
  assert.equal(canTransferFromPiggy(entries, 6001), false);
  assert.equal(canTransferFromPiggy(entries, 0), false);
  assert.equal(canTransferFromPiggy(entries, 1.5), false);
});
test("daily, weekly and monthly reminders use the configured recurrence", () => {
  const sunday = new Date(2026, 11, 6);
  assert.equal(isPiggyReminderDue(sunday, "daily", 0), true);
  assert.equal(isPiggyReminderDue(new Date(2026, 11, 7), "daily", 0), true);
  assert.equal(isPiggyReminderDue(sunday, "weekly", 0), true);
  assert.equal(isPiggyReminderDue(sunday, "weekly", 1), false);
  assert.equal(isPiggyReminderDue(new Date(2026, 11, 28), "monthly", 28), true);
});

test("piggy entry date validation accepts leap days and rejects impossible dates", () => {
  assert.equal(isValidPiggyEntryDate("2024-02-29"), true);
  assert.equal(isValidPiggyEntryDate("2026-02-29"), false);
  assert.equal(isValidPiggyEntryDate("2026-02-30"), false);
  assert.equal(isValidPiggyEntryDate("2026-2-03"), false);
});
