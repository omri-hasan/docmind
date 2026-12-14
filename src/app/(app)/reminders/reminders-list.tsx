"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, Check, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import { formatFieldValue } from "@/lib/ai/format";
import { listDocuments } from "@/lib/documents/client";
import {
  deleteReminderGroup,
  groupReminders,
  listReminders,
  markDone,
  ReminderError,
  type Reminder,
} from "@/lib/reminders/client";
import { localToday, relativeDays } from "@/lib/reminders/logic";

const hebrewDate = (iso: string) => formatFieldValue({ kind: "date", value: iso });
const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-4 text-sm font-medium hover:bg-stone-50 disabled:opacity-60";

export function RemindersList() {
  const { key } = useVault();
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [titles, setTitles] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const today = localToday();

  useEffect(() => {
    listReminders(key).then(setReminders, (err) => {
      setReminders([]);
      setError(err instanceof ReminderError ? err.message : "לא הצלחנו לטעון את התזכורות.");
    });
    listDocuments(key).then(
      (docs) => setTitles(new Map(docs.map((d) => [d.id, d.meta?.title ?? "מסמך"]))),
      () => undefined,
    );
  }, [key]);

  const groups = useMemo(() => groupReminders(reminders ?? []), [reminders]);
  // Needs attention: a group with a notification day that arrived and was not marked done.
  const due = groups.filter((g) => g.rows.some((r) => !r.doneAt && r.remindOn <= today));
  const upcoming = groups.filter(
    (g) => !due.includes(g) && g.rows.some((r) => !r.doneAt && r.remindOn > today),
  );
  const past = groups.filter((g) => !due.includes(g) && !upcoming.includes(g));

  async function run(action: () => Promise<void>, message: string) {
    setError(undefined);
    setStatus(undefined);
    try {
      await action();
      setReminders(await listReminders(key));
      setStatus(message);
    } catch (err) {
      setError(err instanceof ReminderError ? err.message : "הפעולה נכשלה. נסה שוב.");
    }
  }

  if (reminders === null) {
    return (
      <p role="status" className="text-muted">
        טוען את התזכורות…
      </p>
    );
  }

  const groupCard = (g: (typeof groups)[number], kind: "due" | "upcoming" | "past") => {
    const next = g.rows.find((r) => !r.doneAt && r.remindOn > today);
    const title = g.documentId ? titles.get(g.documentId) : undefined;
    return (
      <li
        key={g.groupId}
        className={`rounded-2xl border p-4 ${kind === "due" ? "border-amber-600 bg-amber-50" : "border-border bg-card"}`}
      >
        {g.content ? (
          <p className="font-semibold">
            {g.content.label}: {hebrewDate(g.content.dueDate)}{" "}
            <span className="font-normal">({relativeDays(g.content.dueDate, today)})</span>
          </p>
        ) : (
          <p className="text-muted">לא הצלחנו לפענח את התזכורת.</p>
        )}
        {g.documentId && (
          <p className="mt-1 text-sm">
            מתוך:{" "}
            <Link href={`/documents/${g.documentId}`} className="font-semibold text-primary underline underline-offset-2">
              {title ?? "המסמך"}
            </Link>
          </p>
        )}
        {kind === "upcoming" && next && (
          <p className="mt-1 text-sm text-muted">תזכורת הבאה: {hebrewDate(next.remindOn)}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {kind === "due" && (
            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                run(
                  () => markDone(g.rows.filter((r) => !r.doneAt && r.remindOn <= today).map((r) => r.id)),
                  "סומן כטופל.",
                )
              }
            >
              <Check size={16} aria-hidden="true" />
              סימון כטופל
            </button>
          )}
          <button
            type="button"
            className={buttonClass}
            aria-label={`מחיקת התזכורת ${g.content?.label ?? ""}`}
            onClick={() => run(() => deleteReminderGroup(g.groupId), "התזכורת נמחקה.")}
          >
            <Trash2 size={16} aria-hidden="true" />
            מחיקה
          </button>
        </div>
      </li>
    );
  };

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        תזכורות נוצרות מתוך דף המסמך, לתאריכי תפוגה, חידוש, סוף אחריות ותשלום. מה שכתוב בהן נשמר מוצפן.
      </p>
      <div className="mb-4 space-y-2" aria-live="polite">
        <FormMessage error={error} message={status} />
      </div>

      {groups.length === 0 ? (
        <p className="flex items-center gap-2 text-muted">
          <BellRing size={18} aria-hidden="true" />
          אין עדיין תזכורות.{" "}
          <Link href="/library" className="font-semibold text-primary underline underline-offset-2">
            למסמכים שלי
          </Link>
        </p>
      ) : (
        <div className="space-y-6">
          {due.length > 0 && (
            <section aria-labelledby="due-heading">
              <h2 id="due-heading" className="mb-2 text-lg font-bold">
                דורש תשומת לב ({due.length})
              </h2>
              <ul className="space-y-3">{due.map((g) => groupCard(g, "due"))}</ul>
            </section>
          )}
          {upcoming.length > 0 && (
            <section aria-labelledby="upcoming-heading">
              <h2 id="upcoming-heading" className="mb-2 text-lg font-bold">
                בקרוב ({upcoming.length})
              </h2>
              <ul className="space-y-3">{upcoming.map((g) => groupCard(g, "upcoming"))}</ul>
            </section>
          )}
          {past.length > 0 && (
            <section aria-labelledby="past-heading">
              <h2 id="past-heading" className="mb-2 text-lg font-bold">
                טופלו ({past.length})
              </h2>
              <ul className="space-y-3">{past.map((g) => groupCard(g, "past"))}</ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
