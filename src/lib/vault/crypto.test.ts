// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changePassphrase,
  createVault,
  decryptBytes,
  decryptText,
  encryptBytes,
  encryptText,
  formatRecoveryKey,
  parseRecoveryKey,
  randomBytes,
  resetPassphraseWithRecoveryKey,
  unlockWithPassphrase,
  WrongSecretError,
} from "./crypto.ts";

const USER = "11111111-1111-1111-1111-111111111111";
const OTHER_USER = "22222222-2222-2222-2222-222222222222";
const PASS = "סיסמת כספת ארוכה 123";

test("recovery key round-trips and tolerates how people type it", () => {
  const bytes = randomBytes(32);
  const formatted = formatRecoveryKey(bytes);
  assert.match(formatted, /^([0-9A-Z]{4}-){12}[0-9A-Z]{4}$/);
  assert.deepEqual(parseRecoveryKey(formatted), bytes);
  assert.deepEqual(parseRecoveryKey(formatted.toLowerCase().replaceAll("-", " ")), bytes);
  assert.equal(parseRecoveryKey("ABCD-EFGH"), null);
  assert.equal(parseRecoveryKey(formatted.slice(0, -1) + "U"), null);
});

test("vault opens with the right passphrase and encrypts data", async () => {
  const { record, key } = await createVault(USER, PASS);
  assert.equal(key.extractable, false, "key in memory must not be exportable");
  for (const value of Object.values(record)) {
    assert.ok(!String(value).includes(PASS), "record must not contain the passphrase");
  }

  const reopened = await unlockWithPassphrase(USER, record, PASS);
  const secret = "חוזה שכירות, מסתיים ב-31.12.2027";
  const encrypted = await encryptText(key, secret, "doc:1:summary");
  assert.ok(!encrypted.includes("חוזה"));
  assert.equal(await decryptText(reopened, encrypted, "doc:1:summary"), secret);
});

test("wrong passphrase, wrong user and wrong context are rejected", async () => {
  const { record, key } = await createVault(USER, PASS);
  await assert.rejects(unlockWithPassphrase(USER, record, PASS + "x"), WrongSecretError);
  await assert.rejects(unlockWithPassphrase(OTHER_USER, record, PASS), WrongSecretError);

  const encrypted = await encryptText(key, "x", "doc:1:summary");
  await assert.rejects(decryptText(key, encrypted, "doc:2:summary"));
});

test("recovery key resets the passphrase and keeps the same data key", async () => {
  const { record, key, recoveryKey } = await createVault(USER, PASS);
  const file = randomBytes(5000);
  const encryptedFile = await encryptBytes(key, file, "doc:1:file");

  await assert.rejects(
    resetPassphraseWithRecoveryKey(USER, record, formatRecoveryKey(randomBytes(32)), "new pass 456"),
    WrongSecretError,
  );

  const { key: recovered, update } = await resetPassphraseWithRecoveryKey(
    USER,
    record,
    recoveryKey,
    "new pass 456",
  );
  assert.equal(recovered.extractable, false);
  assert.deepEqual(await decryptBytes(recovered, encryptedFile, "doc:1:file"), file);

  const updated = { ...record, ...update };
  await assert.rejects(unlockWithPassphrase(USER, updated, PASS), WrongSecretError);
  const viaNewPass = await unlockWithPassphrase(USER, updated, "new pass 456");
  assert.deepEqual(await decryptBytes(viaNewPass, encryptedFile, "doc:1:file"), file);

  // The recovery key still works after the reset.
  await resetPassphraseWithRecoveryKey(USER, updated, recoveryKey, "third pass 789");
});

test("changing the passphrase needs the current one and keeps data and recovery key", async () => {
  const { record, key, recoveryKey } = await createVault(USER, PASS);
  const encrypted = await encryptText(key, "פוליסה 123", "doc:1:meta");

  await assert.rejects(changePassphrase(USER, record, "wrong", "new pass 456"), WrongSecretError);

  const { key: changed, update } = await changePassphrase(USER, record, PASS, "new pass 456");
  assert.equal(changed.extractable, false);
  const updated = { ...record, ...update };
  await assert.rejects(unlockWithPassphrase(USER, updated, PASS), WrongSecretError);
  const reopened = await unlockWithPassphrase(USER, updated, "new pass 456");
  assert.equal(await decryptText(reopened, encrypted, "doc:1:meta"), "פוליסה 123");
  await resetPassphraseWithRecoveryKey(USER, updated, recoveryKey, "third pass 789");
});
