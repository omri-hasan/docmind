import { createClient } from "@/lib/supabase/client";
import type { VaultRecord } from "./crypto";

// Reads and writes the `vaults` row from the browser. Row Level Security
// limits every query to the signed-in user's own row. Only locked key
// material passes through here, never the vault key or a passphrase.

const COLUMNS =
  "version,kdf_iterations,kdf_salt,wrapped_key,wrapped_key_iv,recovery_salt,recovery_wrapped_key,recovery_wrapped_key_iv";

let client: ReturnType<typeof createClient> | null = null;
function supabase() {
  client ??= createClient();
  return client;
}

export class VaultStoreError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "VaultStoreError";
  }
}

/** True when the vaults table has not been created yet (migration not run). */
export function isMissingTable(error: unknown) {
  return (
    error instanceof VaultStoreError && (error.code === "PGRST205" || error.code === "42P01")
  );
}

export async function loadVault(): Promise<{ userId: string; record: VaultRecord | null }> {
  const { data: auth } = await supabase().auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) throw new VaultStoreError("not signed in");

  const { data, error } = await supabase()
    .from("vaults")
    .select(COLUMNS)
    .eq("user_id", userId)
    .maybeSingle<VaultRecord>();
  if (error) throw new VaultStoreError(error.message, error.code);
  return { userId, record: data };
}

export async function insertVault(record: VaultRecord) {
  const { error } = await supabase().from("vaults").insert(record);
  if (error) throw new VaultStoreError(error.message, error.code);
}

export async function updateVaultPassphrase(userId: string, update: Partial<VaultRecord>) {
  const { error } = await supabase()
    .from("vaults")
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) throw new VaultStoreError(error.message, error.code);
}
