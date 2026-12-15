"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Copy, Download, KeyRound, LockKeyhole, LogOut, ShieldCheck, type LucideIcon } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import {
  createVault,
  resetPassphraseWithRecoveryKey,
  unlockWithPassphrase,
  WrongSecretError,
  type VaultRecord,
} from "@/lib/vault/crypto";
import {
  insertVault,
  isMissingTable,
  updateVaultPassphrase,
  VaultStoreError,
} from "@/lib/vault/store";
import { AUTO_LOCK_MINUTES, useVaultContext } from "./vault-provider";

export const MIN_PASSPHRASE = 10;
const GENERIC_ERROR = "משהו השתבש. נסה שוב.";

export function checkPassphrase(passphrase: string, confirm: string) {
  if (passphrase.length < MIN_PASSPHRASE) {
    return `סיסמת הכספת צריכה להכיל לפחות ${MIN_PASSPHRASE} תווים.`;
  }
  if (passphrase !== confirm) return "הסיסמאות לא תואמות.";
  return undefined;
}

function storeErrorMessage(error: unknown) {
  if (isMissingTable(error)) {
    return "טבלת הכספת עדיין לא קיימת במסד הנתונים. צריך להריץ את הקובץ 0002_vaults.sql ב-Supabase.";
  }
  // During development, show the technical reason to make setup problems easy to fix.
  // It contains only an error code and message, never vault secrets.
  if (process.env.NODE_ENV === "development" && error instanceof Error) {
    const code = error instanceof VaultStoreError && error.code ? ` [${error.code}]` : "";
    return `${GENERIC_ERROR} (פרטים למפתח:${code} ${error.message})`;
  }
  return GENERIC_ERROR;
}

/** Shows the vault screens until the vault is unlocked, then the page itself. */
export function VaultGate({ children }: { children: React.ReactNode }) {
  const { state, reload } = useVaultContext();
  const [recovering, setRecovering] = useState(false);

  switch (state.status) {
    case "loading":
      return (
        <p role="status" className="py-16 text-center text-muted">
          טוען את הכספת…
        </p>
      );
    case "error":
      return (
        <Screen icon={LockKeyhole} title="לא הצלחנו לטעון את הכספת">
          <FormMessage error={storeErrorMessage(state.error)} />
          <button
            type="button"
            onClick={reload}
            className="mt-4 w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground"
          >
            ניסיון נוסף
          </button>
        </Screen>
      );
    case "setup":
      return <SetupScreen userId={state.userId} />;
    case "locked":
      return recovering ? (
        <RecoverScreen
          userId={state.userId}
          record={state.record}
          onBack={() => setRecovering(false)}
          onDone={() => setRecovering(false)}
        />
      ) : (
        <UnlockScreen
          userId={state.userId}
          record={state.record}
          onForgot={() => setRecovering(true)}
        />
      );
    case "unlocked":
      return children;
  }
}

// ── shared frame ────────────────────────────────────────────────────────────

function Screen({
  icon: Icon,
  title,
  children,
  wide,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  // Move focus to the new screen's title, so screen readers announce the change.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <section className={`mx-auto ${wide ? "max-w-xl" : "max-w-md"}`}>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <Icon size={32} className="text-primary" aria-hidden="true" />
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-xl font-bold focus-visible:outline-none">
          {title}
        </h1>
        <div className="mt-4">{children}</div>
      </div>
      <form action={signOut} className="mt-4 text-center">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted underline underline-offset-2 hover:text-foreground"
        >
          <LogOut size={16} aria-hidden="true" />
          התנתקות
        </button>
      </form>
    </section>
  );
}

// ── first time: choose a passphrase, then save the recovery key ────────────

function SetupScreen({ userId }: { userId: string }) {
  const { unlocked } = useVaultContext();
  const [created, setCreated] = useState<Awaited<ReturnType<typeof createVault>> | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function choosePassphrase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const problem = checkPassphrase(String(form.get("passphrase")), String(form.get("confirm")));
    if (problem) return setError(problem);

    setError(undefined);
    setPending(true);
    try {
      setCreated(await createVault(userId, String(form.get("passphrase"))));
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setPending(false);
    }
  }

  async function finish() {
    if (!created) return;
    setError(undefined);
    setPending(true);
    try {
      await insertVault(created.record);
      unlocked(created.record, created.key);
    } catch (err) {
      setError(storeErrorMessage(err));
      setPending(false);
    }
  }

  if (!created) {
    return (
      <Screen key="choose" icon={ShieldCheck} title="יצירת הכספת שלך">
        <div className="space-y-3 text-sm leading-relaxed">
          <p>
            לפני שמעלים מסמכים, בוחרים <strong>סיסמת כספת</strong>. היא מצפינה את המסמכים שלך
            במכשיר, לפני שהם נשמרים. אף אחד אחר, גם לא מנהלי המערכת, לא יכול לקרוא אותם.
          </p>
          <p>
            זו סיסמה נפרדת מסיסמת ההתחברות. <strong>אנחנו לא שומרים אותה</strong>, ולכן לא נוכל
            לשחזר אותה בשבילך. בשלב הבא תקבל מפתח שחזור למקרה ששכחת.
          </p>
        </div>
        <form onSubmit={choosePassphrase} className="mt-5 space-y-4">
          <Field
            label="סיסמת כספת"
            name="passphrase"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSPHRASE}
            hint={`לפחות ${MIN_PASSPHRASE} תווים. מומלץ משפט קצר שקל לך לזכור.`}
            ltr
            required
          />
          <Field
            label="אימות סיסמת כספת"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSPHRASE}
            ltr
            required
          />
          <FormMessage error={error} />
          <SubmitButton pending={pending}>המשך</SubmitButton>
        </form>
      </Screen>
    );
  }

  return (
    <Screen key="save" icon={KeyRound} title="שמור את מפתח השחזור" wide>
      <p className="text-sm leading-relaxed">
        אם תשכח את סיסמת הכספת, <strong>רק המפתח הזה</strong> יאפשר לך לפתוח אותה. בלעדיו
        המסמכים יאבדו לתמיד. שמור אותו במנהל סיסמאות, או הדפס אותו ושמור במקום בטוח.
      </p>
      <RecoveryKeyCard recoveryKey={created.recoveryKey} />
      <label className="mt-5 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-primary"
        />
        <span>שמרתי את מפתח השחזור במקום בטוח</span>
      </label>
      <div className="mt-4 space-y-4">
        <FormMessage error={error} />
        <button
          type="button"
          onClick={finish}
          disabled={!saved || pending}
          aria-busy={pending}
          className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "רגע…" : "סיום ופתיחת הכספת"}
        </button>
      </div>
    </Screen>
  );
}

function RecoveryKeyCard({ recoveryKey }: { recoveryKey: string }) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setStatus("המפתח הועתק.");
    } catch {
      setStatus("ההעתקה לא הצליחה. סמן את המפתח והעתק ידנית.");
    }
  }

  function download() {
    const text =
      "﻿DocMind: מפתח שחזור לכספת\r\n\r\n" +
      `${recoveryKey}\r\n\r\n` +
      "המפתח פותח את הכספת אם תשכח את סיסמת הכספת.\r\n" +
      "שמור את הקובץ במקום בטוח ואל תשתף אותו עם אף אחד.\r\n";
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "docmind-recovery-key.txt";
    a.click();
    URL.revokeObjectURL(url);
    setStatus(
      "הקובץ docmind-recovery-key.txt נשמר בתיקיית ההורדות שלך. העבר אותו למקום בטוח, למשל מנהל סיסמאות או דיסק חיצוני, ומחק אותו מתיקיית ההורדות.",
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-stone-500 bg-stone-50 p-4">
      <p className="sr-only">מפתח השחזור:</p>
      <p dir="ltr" className="select-all break-all text-center font-mono text-base leading-loose tracking-wide">
        {recoveryKey}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-500 bg-white px-4 text-sm font-medium hover:bg-stone-100"
        >
          <Copy size={16} aria-hidden="true" />
          העתקה
        </button>
        <button
          type="button"
          onClick={download}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-500 bg-white px-4 text-sm font-medium hover:bg-stone-100"
        >
          <Download size={16} aria-hidden="true" />
          הורדה כקובץ
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-center text-sm text-muted">
        {status}
      </p>
    </div>
  );
}

// ── every visit: unlock with the passphrase ────────────────────────────────

function UnlockScreen({
  userId,
  record,
  onForgot,
}: {
  userId: string;
  record: VaultRecord;
  onForgot: () => void;
}) {
  const { unlocked } = useVaultContext();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const passphrase = String(new FormData(event.currentTarget).get("passphrase"));
    setError(undefined);
    setPending(true);
    try {
      unlocked(record, await unlockWithPassphrase(userId, record, passphrase));
    } catch (err) {
      setError(err instanceof WrongSecretError ? "סיסמת הכספת שגויה. נסה שוב." : GENERIC_ERROR);
      setPending(false);
    }
  }

  return (
    <Screen key="unlock" icon={LockKeyhole} title="הכספת נעולה">
      <p className="text-sm text-muted">
        הזן את סיסמת הכספת כדי לגשת למסמכים. הכספת ננעלת אוטומטית אחרי {AUTO_LOCK_MINUTES} דקות
        ללא פעילות.
      </p>
      <form onSubmit={unlock} className="mt-5 space-y-4">
        <Field
          label="סיסמת כספת"
          name="passphrase"
          type="password"
          autoComplete="current-password"
          ltr
          required
        />
        <FormMessage error={error} />
        <SubmitButton pending={pending}>פתיחת הכספת</SubmitButton>
      </form>
      <button
        type="button"
        onClick={onForgot}
        className="mt-4 text-sm text-primary underline underline-offset-2"
      >
        שכחתי את סיסמת הכספת
      </button>
    </Screen>
  );
}

// ── forgotten passphrase: recovery key + new passphrase ────────────────────

function RecoverScreen({
  userId,
  record,
  onBack,
  onDone,
}: {
  userId: string;
  record: VaultRecord;
  onBack: () => void;
  onDone: () => void;
}) {
  const { unlocked } = useVaultContext();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function recover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const passphrase = String(form.get("passphrase"));
    const problem = checkPassphrase(passphrase, String(form.get("confirm")));
    if (problem) return setError(problem);

    setError(undefined);
    setPending(true);
    try {
      const { key, update } = await resetPassphraseWithRecoveryKey(
        userId,
        record,
        String(form.get("recoveryKey")),
        passphrase,
      );
      await updateVaultPassphrase(userId, update);
      onDone();
      unlocked({ ...record, ...update }, key);
    } catch (err) {
      setError(
        err instanceof WrongSecretError
          ? "מפתח השחזור שגוי. בדוק שהעתקת את כולו."
          : storeErrorMessage(err),
      );
      setPending(false);
    }
  }

  return (
    <Screen key="recover" icon={KeyRound} title="שחזור עם מפתח השחזור">
      <p className="text-sm text-muted">
        הזן את מפתח השחזור שקיבלת ביצירת הכספת, ובחר סיסמת כספת חדשה. המסמכים שלך יישארו
        כמו שהם.
      </p>
      <form onSubmit={recover} className="mt-5 space-y-4">
        <Field
          label="מפתח שחזור"
          name="recoveryKey"
          type="text"
          autoComplete="off"
          spellCheck={false}
          hint="13 קבוצות של 4 תווים, למשל ABCD-EFGH-…"
          ltr
          required
        />
        <Field
          label="סיסמת כספת חדשה"
          name="passphrase"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSPHRASE}
          hint={`לפחות ${MIN_PASSPHRASE} תווים`}
          ltr
          required
        />
        <Field
          label="אימות סיסמת כספת חדשה"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSPHRASE}
          ltr
          required
        />
        <FormMessage error={error} />
        <SubmitButton pending={pending}>שמירה ופתיחת הכספת</SubmitButton>
      </form>
      <button
        type="button"
        onClick={onBack}
        className="mt-4 text-sm text-primary underline underline-offset-2"
      >
        חזרה לפתיחה עם סיסמה
      </button>
    </Screen>
  );
}

// ── header button ───────────────────────────────────────────────────────────

export function LockButton() {
  const { state, lock } = useVaultContext();
  if (state.status !== "unlocked") return null;
  return (
    <button
      type="button"
      onClick={lock}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted hover:bg-background hover:text-foreground"
    >
      <LockKeyhole size={16} aria-hidden="true" />
      נעילה
    </button>
  );
}
