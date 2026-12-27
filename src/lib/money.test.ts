import assert from "node:assert/strict";
import test from "node:test";
import { parseVnd, formatVndInput } from "./money.ts";

test("VND parser accepts thousands and shorthand k/m values", () => {
  assert.equal(parseVnd("100.000"), 100_000);
  assert.equal(parseVnd("11k"), 11_000);
  assert.equal(parseVnd("50k"), 50_000);
  assert.equal(parseVnd("100k"), 100_000);
  assert.equal(parseVnd("1m"), 1_000_000);
  assert.equal(parseVnd("1,5m"), 1_500_000);
  assert.equal(parseVnd("1.25k"), 1_250);
});
test("VND parser rejects malformed and unsafe values", () => {
  assert.equal(parseVnd(""), null);
  assert.equal(parseVnd("abc"), null);
  assert.equal(parseVnd("1kk"), null);
  assert.equal(parseVnd("1.5"), 15);
  assert.equal(parseVnd("9007199254740992"), null);
});
test("input formatter groups VND thousands", () => {
  assert.equal(formatVndInput("100000"), "100.000");
  assert.equal(formatVndInput("11k"), "11.000");
});
