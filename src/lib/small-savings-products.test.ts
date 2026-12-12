import test from "node:test";
import assert from "node:assert/strict";
import { SMALL_SAVINGS_PRODUCTS, SMALL_SAVINGS_PRODUCTS_AS_OF } from "./small-savings-products.ts";

test("small-savings catalogue contains only products in the requested initial range", () => {
  assert.ok(SMALL_SAVINGS_PRODUCTS.length >= 1);
  for (const product of SMALL_SAVINGS_PRODUCTS) {
    assert.ok(product.minimumInitialVnd >= 100_000, product.id);
    assert.ok(product.minimumInitialVnd <= 300_000, product.id);
  }
});

test("each catalogue entry has a source and a product-specific explanation", () => {
  for (const product of SMALL_SAVINGS_PRODUCTS) {
    assert.match(product.sourceUrl, /^https:\/\//, product.id);
    assert.ok(product.sourceLabel.trim().length > 0, product.id);
    assert.ok(product.note.trim().length > 0, product.id);
  }
});

test("the catalogue declares when its minimum-deposit information was checked", () => {
  assert.match(SMALL_SAVINGS_PRODUCTS_AS_OF, /^\d{4}-\d{2}-\d{2}$/);
});
