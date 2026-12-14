"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type BlockState = { error?: string; message?: string } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Suspends or restores an account. The database function itself checks that
// the caller is an admin, so this action cannot be used by anyone else.
export async function setBlocked(_prev: BlockState, formData: FormData): Promise<BlockState> {
  const userId = String(formData.get("userId") ?? "");
  const block = formData.get("block") === "1";
  if (!UUID.test(userId)) return { error: "משתמש לא תקין." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { error: "צריך להתחבר מחדש." };

  const { error } = await supabase.rpc("admin_set_blocked", { p_user: userId, p_blocked: block });
  if (error) {
    if (error.code === "22023") return { error: "אי אפשר להשהות את החשבון של עצמך." };
    if (error.code === "42501") return { error: "רק מנהלים יכולים לבצע את הפעולה הזו." };
    console.error("admin: set blocked failed", error.code);
    return { error: "הפעולה נכשלה. נסה שוב בעוד רגע." };
  }

  refresh();
  return { message: block ? "החשבון הושהה." : "החשבון הופעל מחדש." };
}
