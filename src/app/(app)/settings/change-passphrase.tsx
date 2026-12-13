"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { checkPassphrase, MIN_PASSPHRASE } from "@/components/vault/vault-gate";
import { useVaultContext } from "@/components/vault/vault-provider";
import { changePassphrase, WrongSecretError } from "@/lib/vault/crypto";
import { updateVaultPassphrase } from "@/lib/vault/store";

// Settings card: change the vault passphrase while the current one is known.
// The data key and the recovery key do not change, so nothing is re-encrypted.
export function ChangePassphrase() {
  const { state, unlocked } = useVaultContext();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();

  if (state.status !== "unlocked") return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold">
        <KeyRound size={18} aria-hidden="true" className="text-primary" />
        סיסמת הכספת
      </h2>
      <p className="mt-1 text-sm text-muted">
        שינוי הסיסמה לא משנה את מפתח השחזור ולא דורש להצפין מחדש את המסמכים.
      </p>
      <div className="mt-3" aria-live="polite">
        {!open && <FormMessage message={message} />}
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMessage(undefined);
          }}
          className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-slate-500 px-4 text-sm font-medium hover:bg-slate-50"
        >
          שינוי סיסמת הכספת
        </button>
      ) : (
        <form
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const current = String(form.get("current") ?? "");
            const next = String(form.get("next") ?? "");
            const problem = checkPassphrase(next, String(form.get("confirm") ?? ""));
            if (problem) return setError(problem);
            if (next === current) return setError("הסיסמה החדשה זהה לנוכחית.");
            setError(undefined);
            setPending(true);
            try {
              const { key, update } = await changePassphrase(state.userId, state.record, current, next);
              await updateVaultPassphrase(state.userId, update);
              unlocked({ ...state.record, ...update }, key);
              setOpen(false);
              setMessage("סיסמת הכספת שונתה. מעכשיו פותחים את הכספת עם הסיסמה החדשה.");
            } catch (err) {
              setError(
                err instanceof WrongSecretError
                  ? "הסיסמה הנוכחית שגויה."
                  : "השינוי נכשל, והסיסמה הקודמת עדיין בתוקף. נסה שוב.",
              );
            } finally {
              setPending(false);
            }
          }}
        >
          <Field name="current" type="password" label="הסיסמה הנוכחית" autoComplete="current-password" required autoFocus />
          <Field
            name="next"
            type="password"
            label="סיסמה חדשה"
            autoComplete="new-password"
            minLength={MIN_PASSPHRASE}
            hint={`לפחות ${MIN_PASSPHRASE} תווים`}
            required
          />
          <Field name="confirm" type="password" label="אימות הסיסמה החדשה" autoComplete="new-password" required />
          <FormMessage error={error} />
          <div className="flex flex-wrap gap-2">
            <div className="min-w-40">
              <SubmitButton pending={pending}>שמירת הסיסמה</SubmitButton>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(undefined);
              }}
              className="min-h-11 rounded-xl px-4 font-medium hover:bg-slate-50"
            >
              ביטול
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
