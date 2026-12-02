import { describe, expect, it } from "vitest";
import { canTransferFromPiggy, isPiggyReminderDue, summarizePiggy, type PiggyEntry } from "./piggy-bank";

const entries: PiggyEntry[] = [
  { id: "1", kind: "add", date: "2026-12-01", amount: 5000, note: "" },
  { id: "2", kind: "add", date: "2026-12-02", amount: 3000, note: "" },
  { id: "3", kind: "transfer", date: "2026-12-03", amount: 2000, note: "Gửi ngân hàng" },
];

describe("piggy bank ledger", () => {
  it("keeps contributions and transfers separate without double counting", () => {
    expect(summarizePiggy(entries)).toEqual({ totalAdded: 8000, totalTransferred: 2000, balance: 6000 });
  });
  it("only allows positive whole-VND transfers within the available balance", () => {
    expect(canTransferFromPiggy(entries, 6000)).toBe(true);
    expect(canTransferFromPiggy(entries, 6001)).toBe(false);
    expect(canTransferFromPiggy(entries, 0)).toBe(false);
    expect(canTransferFromPiggy(entries, 1.5)).toBe(false);
  });
  it("checks weekly and monthly reminder days", () => {
    const sunday = new Date(2026, 11, 6);
    expect(isPiggyReminderDue(sunday, "weekly", 0)).toBe(true);
    expect(isPiggyReminderDue(sunday, "weekly", 1)).toBe(false);
    expect(isPiggyReminderDue(new Date(2026, 11, 28), "monthly", 28)).toBe(true);
  });
});
