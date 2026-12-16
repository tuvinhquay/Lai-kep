import assert from "node:assert/strict";
import test from "node:test";
import { createPinVerifier, verifyPin } from "./pin-lock.ts";

test("PIN verifier accepts the correct six-digit PIN and rejects a wrong one", async () => {
  const verifier = await createPinVerifier("482619");
  assert.equal(await verifyPin("482619", verifier), true);
  assert.equal(await verifyPin("482610", verifier), false);
});

test("PIN verifier rejects malformed PINs", async () => {
  await assert.rejects(() => createPinVerifier("1234"), /đúng 6 chữ số/);
  const verifier = await createPinVerifier("482619");
  assert.equal(await verifyPin("12ab19", verifier), false);
});
