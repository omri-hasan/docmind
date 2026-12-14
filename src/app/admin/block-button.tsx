"use client";

import { useActionState } from "react";
import { setBlocked, type BlockState } from "./actions";

export function BlockButton({
  userId,
  label,
  blocked,
}: {
  userId: string;
  label: string;
  blocked: boolean;
}) {
  const [state, action, pending] = useActionState<BlockState, FormData>(setBlocked, undefined);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!blocked && !window.confirm(`להשהות את החשבון של ${label}? הוא לא יוכל להעלות מסמכים או להשתמש ב-AI עד שתפעיל אותו מחדש.`)) {
          e.preventDefault();
        }
      }}
      className="flex flex-col items-start gap-1"
    >
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="block" value={blocked ? "0" : "1"} />
      <button
        type="submit"
        disabled={pending}
        aria-label={blocked ? `הפעלה מחדש של ${label}` : `השהיית ${label}`}
        className={`min-h-11 rounded-xl border px-3 text-sm font-medium transition disabled:opacity-60 ${
          blocked
            ? "border-border bg-card text-foreground hover:bg-accent"
            : "border-red-300 bg-card text-red-700 hover:bg-red-50"
        }`}
      >
        {pending ? "שומר…" : blocked ? "הפעלה מחדש" : "השהיה"}
      </button>
      <span role="status" aria-live="polite" className="text-xs">
        {state?.error && <span className="text-red-700">{state.error}</span>}
        {state?.message && <span className="text-muted">{state.message}</span>}
      </span>
    </form>
  );
}
