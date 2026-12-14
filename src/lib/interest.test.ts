import assert from "node:assert/strict";
import test from "node:test";
import { accrue, plannedTopUps, project, summarize, type Deposit } from "./interest.ts";
import { defaultSettings } from "./interest.ts";

test("đủ 12 tháng, lãi kép 6%/năm", () => {
  const result = accrue(10_000_000, 6, new Date(2025, 10, 30), new Date(2026, 10, 30));
  assert.equal(result.fullMonths, 12);
  assert.equal(result.stubDays, 0);
  const expected = 10_000_000 * 1.005 ** 12;
  assert.ok(Math.abs(result.balance - expected) < 0.01);
  assert.ok(result.interest > 600_000);
});

test("chưa đủ tháng thì tính ngày / 365", () => {
  const result = accrue(10_000_000, 6, new Date(2026, 10, 1), new Date(2026, 10, 11));
  assert.equal(result.fullMonths, 0);
  assert.equal(result.stubDays, 10);
  const expected = 10_000_000 * (1 + 0.06 * (10 / 365));
  assert.ok(Math.abs(result.balance - expected) < 0.01);
});

test("cùng ngày hoặc ngày tương lai thì lãi bằng 0", () => {
  const same = accrue(5_000_000, 7, new Date(2026, 10, 30), new Date(2026, 10, 30));
  assert.equal(same.interest, 0);
  const future = accrue(5_000_000, 7, new Date(2026, 11, 2), new Date(2026, 10, 30));
  assert.equal(future.interest, 0);
  assert.equal(future.balance, 5_000_000);
});

test("lãi suất 0 thì gốc không đổi", () => {
  const result = accrue(8_000_000, 0, new Date(2024, 0, 1), new Date(2026, 0, 1));
  assert.equal(result.balance, 8_000_000);
  assert.equal(result.interest, 0);
});

test("ngày 31 không bị kẹt ở cuối tháng hai", () => {
  const result = accrue(1_000_000, 6, new Date(2026, 0, 31), new Date(2026, 2, 31));
  assert.equal(result.fullMonths, 2);
  assert.equal(result.stubDays, 0);
});

test("một tháng tròn rồi thêm ngày lẻ", () => {
  const result = accrue(10_000_000, 6, new Date(2026, 0, 15), new Date(2026, 1, 25));
  assert.equal(result.fullMonths, 1);
  assert.equal(result.stubDays, 10);
  const afterMonth = 10_000_000 * 1.005;
  const expected = afterMonth * (1 + 0.06 * (10 / 365));
  assert.ok(Math.abs(result.balance - expected) < 0.01);
});

test("khoản ngày tương lai không cộng vào tổng đã gửi", () => {
  const deposits: Deposit[] = [
    {
      id: "a",
      amount: 1_000_000,
      date: "2026-11-01",
      bankId: "vpbank",
      bankName: "VPBank",
      annualRate: 6.6,
      note: "",
    },
    {
      id: "b",
      amount: 500_000,
      date: "2026-12-20",
      bankId: "vpbank",
      bankName: "VPBank",
      annualRate: 6.6,
      note: "",
    },
  ];
  const summary = summarize(deposits, new Date(2026, 10, 30));
  assert.equal(summary.deposited, 1_000_000);
  assert.equal(summary.scheduled, 500_000);
  assert.ok(summary.interest > 0);
  assert.equal(summary.total, summary.deposited + summary.interest);
  assert.equal(summary.lines.length, 2);
});

test("kế hoạch không gửi thêm nếu tháng này đã đủ mục tiêu", () => {
  const deposits: Deposit[] = [
    {
      id: "a",
      amount: 2_000_000,
      date: "2026-11-05",
      bankId: "mbv",
      bankName: "MBV",
      annualRate: 7,
      note: "",
    },
  ];
  const today = new Date(2026, 10, 30);
  const extras = plannedTopUps(deposits, defaultSettings, today, new Date(2026, 11, 30));
  assert.equal(
    extras.some((item) => item.date.startsWith("2026-11")),
    false,
  );
  assert.equal(extras.length, 1);
  assert.equal(extras[0]?.amount, 2_000_000);
  assert.equal(extras[0]?.date, "2026-12-05");
});

test("đường dự kiến sau 12 tháng không thấp hơn số đã ghi", () => {
  const deposits: Deposit[] = [
    {
      id: "a",
      amount: 5_000_000,
      date: "2026-01-05",
      bankId: "lpbank",
      bankName: "LPBank",
      annualRate: 6.7,
      note: "",
    },
  ];
  const points = project(deposits, defaultSettings, new Date(2026, 10, 30), 12);
  assert.equal(points.length, 13);
  for (const point of points) {
    assert.ok(point.ifRegular + 0.01 >= point.recorded);
  }
  assert.ok(points[12]!.ifRegular > points[0]!.ifRegular);
});
