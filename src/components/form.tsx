"use client";

import { useId } from "react";

// Accessible text field: the label is tied to the input, and the hint is
// announced by screen readers through aria-describedby.
export function Field({
  label,
  hint,
  ltr,
  optional,
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  hint?: string;
  ltr?: boolean;
  optional?: boolean;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (לא חובה)</span>}
      </label>
      <input
        id={id}
        aria-describedby={hintId}
        dir={ltr ? "ltr" : undefined}
        {...input}
        className="w-full rounded-xl border border-slate-500 bg-white px-3 py-2.5 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

// Error and success messages. role="alert"/"status" makes screen readers
// read them out as soon as they appear.
export function FormMessage({ error, message }: { error?: string; message?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {message}
      </p>
    );
  }
  return null;
}

export function SubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "רגע…" : children}
    </button>
  );
}

export const cardClass =
  "w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8";
