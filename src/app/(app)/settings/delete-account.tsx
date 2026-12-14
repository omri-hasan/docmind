"use client";

import { useId, useState } from "react";
import { Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import { createClient } from "@/lib/supabase/client";

const CONFIRM_WORD = "מחיקה";
const BUCKET = "documents";

/** Removes every file in the user's Storage folder, page by page. */
async function removeAllFiles(userId: string) {
  const storage = createClient().storage.from(BUCKET);
  for (;;) {
    const { data, error } = await storage.list(userId, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const { error: removeError } = await storage.remove(data.map((f) => `${userId}/${f.name}`));
    if (removeError) throw removeError;
  }
}

export function DeleteAccount() {
  const { userId } = useVault();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [step, setStep] = useState<string>();
  const [error, setError] = useState<string>();

  async function deleteEverything() {
    setError(undefined);
    try {
      setStep("מוחק את הקבצים…");
      await removeAllFiles(userId);
      setStep("מוחק את החשבון ואת כל המידע…");
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("delete_my_account");
      if (rpcError) {
        throw new Error(
          rpcError.code === "PGRST202" ? "missing" : "rpc",
        );
      }
      await supabase.auth.signOut({ scope: "local" });
      for (const store of [localStorage, sessionStorage]) {
        Object.keys(store)
          .filter((k) => k.startsWith("docmind:"))
          .forEach((k) => store.removeItem(k));
      }
      window.location.replace("/login?deleted=1");
    } catch (err) {
      setStep(undefined);
      setError(
        err instanceof Error && err.message === "missing"
          ? "פונקציית המחיקה עוד לא נוצרה ב-Supabase (צריך להריץ את 0009_security.sql). הקבצים כבר נמחקו."
          : "המחיקה לא הושלמה. נסה שוב. אם הבעיה חוזרת, פנה אלינו.",
      );
    }
  }

  return (
    <div className="rounded-2xl border border-red-300 bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-red-800">
        <Trash2 size={18} aria-hidden="true" />
        מחיקת החשבון וכל המידע
      </h2>
      <p className="mt-1 text-sm text-muted">
        מוחק לצמיתות את כל המסמכים, הקבצים, הפרטים, השיחות, התזכורות, הכספת והחשבון עצמו. אי אפשר לבטל
        את זה, ואי אפשר לשחזר את המידע.
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-red-700 px-4 text-sm font-semibold text-red-800 hover:bg-red-50"
        >
          אני רוצה למחוק את החשבון
        </button>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim() !== CONFIRM_WORD) {
              setError(`כדי לאשר, כתוב בדיוק: ${CONFIRM_WORD}`);
              return;
            }
            void deleteEverything();
          }}
        >
          <div>
            <label htmlFor={`${id}-confirm`} className="mb-1 block text-sm font-medium">
              כדי לאשר, כתוב: <strong>{CONFIRM_WORD}</strong>
            </label>
            <input
              id={`${id}-confirm`}
              autoFocus
              autoComplete="off"
              value={typed}
              disabled={Boolean(step)}
              onChange={(e) => setTyped(e.target.value)}
              className="min-h-11 w-full max-w-xs rounded-xl border border-stone-500 bg-white px-3 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/30"
            />
          </div>
          <div aria-live="polite">
            {step && (
              <p role="status" className="text-sm font-medium">
                {step}
              </p>
            )}
          </div>
          <FormMessage error={error} />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={Boolean(step)}
              aria-busy={Boolean(step)}
              className="min-h-11 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              מחיקה לצמיתות
            </button>
            <button
              type="button"
              disabled={Boolean(step)}
              onClick={() => {
                setOpen(false);
                setTyped("");
                setError(undefined);
              }}
              className="min-h-11 rounded-xl px-4 text-sm font-medium hover:bg-stone-50"
            >
              ביטול
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
