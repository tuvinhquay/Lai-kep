import assert from "node:assert/strict";
import test from "node:test";
import { decryptBackup, encryptBackup } from "./backup-crypto.ts";

test("AES-GCM backup encrypts and restores the original payload", async () => {
  const payload = { app: "lai-kep", schemaVersion: 3, deposits: [{ amount: 125000 }] };
  const encrypted = await encryptBackup(payload, "savings-safe-passphrase");
  assert.equal(encrypted.app, "lai-kep-encrypted-backup");
  assert.notEqual(encrypted.ciphertext, JSON.stringify(payload));
  assert.deepEqual(await decryptBackup(encrypted, "savings-safe-passphrase"), payload);
});

test("AES-GCM backup rejects a wrong password", async () => {
  const encrypted = await encryptBackup({ privateNote: "hidden" }, "savings-safe-passphrase");
  await assert.rejects(() => decryptBackup(encrypted, "wrong-passphrase"), /Không giải mã được backup/);
});
