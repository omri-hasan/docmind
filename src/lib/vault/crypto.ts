// DocMind vault cryptography. Runs in the browser (and in Node for tests)
// using only the built-in Web Crypto API. No secret ever leaves the device:
//
//   vault key     random AES-256-GCM key that encrypts all of the user's data
//   passphrase  ──PBKDF2-SHA256──▶ key that locks ("wraps") copy #1 of the vault key
//   recovery key ──HKDF-SHA256───▶ key that locks copy #2 of the vault key
//
// The database stores only the two locked copies plus salts and IVs. Every
// locked copy is bound to the user's id (AES-GCM additional data), so a vault
// row copied onto another account will not open.
//
// This file has no imports so it can be tested directly with `node --test`.

export const PBKDF2_ITERATIONS = 600_000;
const VAULT_VERSION = 1;
const RECOVERY_KEY_BYTES = 32;
const IV_BYTES = 12;
const SALT_BYTES = 16;
const PAYLOAD_VERSION = 1;

const subtle = globalThis.crypto.subtle;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** The columns of the `vaults` table that hold key material. */
export type VaultRecord = {
  version: number;
  kdf_iterations: number;
  kdf_salt: string;
  wrapped_key: string;
  wrapped_key_iv: string;
  recovery_salt: string;
  recovery_wrapped_key: string;
  recovery_wrapped_key_iv: string;
};

/** The passphrase or recovery key did not open the vault. */
export class WrongSecretError extends Error {
  constructor() {
    super("wrong vault secret");
    this.name = "WrongSecretError";
  }
}

// ── bytes and text encodings ────────────────────────────────────────────────

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function fromBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Crockford base32: no I, L, O or U, so the recovery key is easy to copy by hand.
const BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** 32 random bytes → "ABCD-EFGH-…" (13 groups of 4 characters). */
export function formatRecoveryKey(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out.match(/.{1,4}/g)!.join("-");
}

/** Accepts the key as the user typed it (any case, spaces or dashes). Null if malformed. */
export function parseRecoveryKey(input: string): Uint8Array<ArrayBuffer> | null {
  const clean = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  const expectedChars = Math.ceil((RECOVERY_KEY_BYTES * 8) / 5);
  if (clean.length !== expectedChars) return null;

  const bytes = new Uint8Array(RECOVERY_KEY_BYTES);
  let bits = 0;
  let value = 0;
  let index = 0;
  for (const char of clean) {
    const digit = BASE32.indexOf(char);
    if (digit === -1) return null;
    value = ((value << 5) | digit) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      if (index < bytes.length) bytes[index++] = (value >>> (bits - 8)) & 0xff;
      bits -= 8;
    }
  }
  return bytes;
}

// ── key derivation and wrapping ─────────────────────────────────────────────

function vaultAad(userId: string) {
  return encoder.encode(`docmind/vault/v${VAULT_VERSION}/${userId}`);
}

async function passphraseKek(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const base = await subtle.importKey(
    "raw",
    encoder.encode(passphrase.normalize("NFC")),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}

async function recoveryKek(recoveryKey: Uint8Array<ArrayBuffer>, salt: Uint8Array<ArrayBuffer>) {
  const base = await subtle.importKey("raw", recoveryKey, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info: encoder.encode("docmind/vault/recovery/v1") },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}

async function wrap(vaultKey: CryptoKey, kek: CryptoKey, userId: string) {
  const iv = randomBytes(IV_BYTES);
  const wrapped = await subtle.wrapKey("raw", vaultKey, kek, {
    name: "AES-GCM",
    iv,
    additionalData: vaultAad(userId),
  });
  return { wrapped: toBase64(new Uint8Array(wrapped)), iv: toBase64(iv) };
}

async function unwrap(
  wrapped: string,
  iv: string,
  kek: CryptoKey,
  userId: string,
  extractable: boolean,
): Promise<CryptoKey> {
  try {
    return await subtle.unwrapKey(
      "raw",
      fromBase64(wrapped),
      kek,
      { name: "AES-GCM", iv: fromBase64(iv), additionalData: vaultAad(userId) },
      { name: "AES-GCM", length: 256 },
      extractable,
      ["encrypt", "decrypt"],
    );
  } catch {
    // AES-GCM authentication failed: wrong secret, or the row was tampered with.
    throw new WrongSecretError();
  }
}

// ── vault lifecycle ─────────────────────────────────────────────────────────

/**
 * Creates a new vault. Returns the row to store, the unlocked vault key
 * (non-extractable) and the recovery key to show the user exactly once.
 */
export async function createVault(userId: string, passphrase: string) {
  const vaultKey = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);

  const kdfSalt = randomBytes(SALT_BYTES);
  const pwKek = await passphraseKek(passphrase, kdfSalt, PBKDF2_ITERATIONS);
  const pwCopy = await wrap(vaultKey, pwKek, userId);

  const recoveryBytes = randomBytes(RECOVERY_KEY_BYTES);
  const recoverySalt = randomBytes(SALT_BYTES);
  const recCopy = await wrap(vaultKey, await recoveryKek(recoveryBytes, recoverySalt), userId);

  const record: VaultRecord = {
    version: VAULT_VERSION,
    kdf_iterations: PBKDF2_ITERATIONS,
    kdf_salt: toBase64(kdfSalt),
    wrapped_key: pwCopy.wrapped,
    wrapped_key_iv: pwCopy.iv,
    recovery_salt: toBase64(recoverySalt),
    recovery_wrapped_key: recCopy.wrapped,
    recovery_wrapped_key_iv: recCopy.iv,
  };

  // Re-open our own copy so the key kept in memory cannot be exported.
  const key = await unwrap(pwCopy.wrapped, pwCopy.iv, pwKek, userId, false);
  return { record, key, recoveryKey: formatRecoveryKey(recoveryBytes) };
}

/** Opens the vault with the passphrase. Throws WrongSecretError if it is wrong. */
export async function unlockWithPassphrase(userId: string, record: VaultRecord, passphrase: string) {
  const kek = await passphraseKek(passphrase, fromBase64(record.kdf_salt), record.kdf_iterations);
  return unwrap(record.wrapped_key, record.wrapped_key_iv, kek, userId, false);
}

/**
 * Forgotten passphrase: opens the vault with the recovery key and locks it
 * with a new passphrase. The recovery key stays valid. Returns the unlocked
 * key and the columns to update.
 */
export async function resetPassphraseWithRecoveryKey(
  userId: string,
  record: VaultRecord,
  recoveryKeyInput: string,
  newPassphrase: string,
) {
  const recoveryBytes = parseRecoveryKey(recoveryKeyInput);
  if (!recoveryBytes) throw new WrongSecretError();

  const recKek = await recoveryKek(recoveryBytes, fromBase64(record.recovery_salt));
  // Extractable only for this moment, so it can be locked with the new passphrase.
  const vaultKey = await unwrap(
    record.recovery_wrapped_key,
    record.recovery_wrapped_key_iv,
    recKek,
    userId,
    true,
  );

  const kdfSalt = randomBytes(SALT_BYTES);
  const pwKek = await passphraseKek(newPassphrase, kdfSalt, PBKDF2_ITERATIONS);
  const pwCopy = await wrap(vaultKey, pwKek, userId);

  const update = {
    kdf_iterations: PBKDF2_ITERATIONS,
    kdf_salt: toBase64(kdfSalt),
    wrapped_key: pwCopy.wrapped,
    wrapped_key_iv: pwCopy.iv,
  } satisfies Partial<VaultRecord>;

  const key = await unwrap(pwCopy.wrapped, pwCopy.iv, pwKek, userId, false);
  return { key, update };
}

/**
 * Changes the passphrase when the current one is known. The data key and the
 * recovery key stay the same. Throws WrongSecretError if the current one is wrong.
 */
export async function changePassphrase(
  userId: string,
  record: VaultRecord,
  currentPassphrase: string,
  newPassphrase: string,
) {
  const oldKek = await passphraseKek(currentPassphrase, fromBase64(record.kdf_salt), record.kdf_iterations);
  // Extractable only for this moment, so it can be locked with the new passphrase.
  const vaultKey = await unwrap(record.wrapped_key, record.wrapped_key_iv, oldKek, userId, true);

  const kdfSalt = randomBytes(SALT_BYTES);
  const pwKek = await passphraseKek(newPassphrase, kdfSalt, PBKDF2_ITERATIONS);
  const pwCopy = await wrap(vaultKey, pwKek, userId);
  const update = {
    kdf_iterations: PBKDF2_ITERATIONS,
    kdf_salt: toBase64(kdfSalt),
    wrapped_key: pwCopy.wrapped,
    wrapped_key_iv: pwCopy.iv,
  } satisfies Partial<VaultRecord>;
  const key = await unwrap(pwCopy.wrapped, pwCopy.iv, pwKek, userId, false);
  return { key, update };
}

// ── encrypting user data ────────────────────────────────────────────────────
// Format: [version byte][12-byte IV][AES-GCM ciphertext + tag].
// `context` (for example "document:<id>:summary") is bound to the ciphertext,
// so a value cannot be moved to another record or field unnoticed.

export async function encryptBytes(
  key: CryptoKey,
  data: Uint8Array<ArrayBuffer>,
  context = "",
): Promise<Uint8Array<ArrayBuffer>> {
  const iv = randomBytes(IV_BYTES);
  const ciphertext = await subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(context) },
    key,
    data,
  );
  const out = new Uint8Array(1 + IV_BYTES + ciphertext.byteLength);
  out[0] = PAYLOAD_VERSION;
  out.set(iv, 1);
  out.set(new Uint8Array(ciphertext), 1 + IV_BYTES);
  return out;
}

export async function decryptBytes(
  key: CryptoKey,
  payload: Uint8Array<ArrayBuffer>,
  context = "",
): Promise<Uint8Array<ArrayBuffer>> {
  if (payload[0] !== PAYLOAD_VERSION) throw new Error("unsupported payload version");
  const iv = payload.slice(1, 1 + IV_BYTES);
  const ciphertext = payload.slice(1 + IV_BYTES);
  const plain = await subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(context) },
    key,
    ciphertext,
  );
  return new Uint8Array(plain);
}

/** Encrypts text to a base64 string, ready for a text column. */
export async function encryptText(key: CryptoKey, text: string, context = "") {
  return toBase64(await encryptBytes(key, encoder.encode(text), context));
}

export async function decryptText(key: CryptoKey, base64: string, context = "") {
  return decoder.decode(await decryptBytes(key, fromBase64(base64), context));
}
