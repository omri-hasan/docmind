"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { BellPlus, BellRing, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { OffsetPicker } from "@/components/reminders/offset-picker";
import { useVault } from "@/components/vault/vault-provider";
import { DATE_ROLE_LABELS } from "@/lib/ai/analysis-types";
import { formatFieldValue } from "@/lib/ai/format";
import type { DocumentItem } from "@/lib/documents/client";
import {
  createReminder,
  deleteReminderGroup,
  groupReminders,
  listReminders,
  ReminderError,
  type Reminder,
} from "@/lib/reminders/client";
import {
  DEFAULT_OFFSETS,
  localToday,
  relativeDays,
  suggestReminders,
  type ReminderSuggestion,
} from "@/lib/reminders/logic";

const hebrewDate = (iso: string) => formatFieldValue({ kind: "date", value: iso });
const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 bg-card px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-60";
const primaryClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60";

export function DocumentReminders({ doc }: { doc: DocumentItem }) {
  const { key } = useVault();
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const today = localToday();

  useEffect(() => {
    listReminders(key, doc.id).then(setReminders, (err) => {
      setReminders([]);
      setError(err instanceof ReminderError ? err.message : "לא הצלחנו לטעון את התזכורות.");
    });
  }, [key, doc.id]);

  const groups = useMemo(() => groupReminders(reminders ?? []), [reminders]);
  const suggestions = useMemo(() => {
    const taken = new Set(groups.map((g) => `${g.content?.label}|${g.content?.dueDate}`));
    return suggestReminders(doc.analysis?.fields ?? [], today).filter(
      (s) => !taken.has(`${s.fieldLabel}|${s.dueDate}`),
    );
  }, [doc.analysis?.fields, groups, today]);

  async function refresh(message: string) {
    setReminders(await listReminders(key, doc.id));
    setStatus(message);
  }

  async function create(about: { label: string; dateRole: ReminderSuggestion["dateRole"] | null; dueDate: string }, offsets: number[]) {
    setError(undefined);
    setStatus(undefined);
    if (!offsets.length) {
      setError("צריך לבחור לפחות מועד אחד להזכרה.");
      return false;
    }
    try {
      const count = await createReminder(key, doc.id, about, offsets);
      await refresh(count === 1 ? "התזכורת נוצרה." : `נוצרו ${count} תזכורות.`);
      return true;
    } catch (err) {
      setError(err instanceof ReminderError ? err.message : "יצירת התזכורת נכשלה.");
      return false;
    }
  }

  if (reminders === null) return null;

  return (
    <section aria-labelledby="reminders-heading" className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 id="reminders-heading" className="flex items-center gap-2 text-lg font-bold">
        <BellRing size={20} aria-hidden="true" className="text-primary" />
        תזכורות
      </h2>

      <div className="mt-3 space-y-2" aria-live="polite">
        <FormMessage error={error} message={status} />
      </div>

      {groups.length > 0 && (
        <ul className="mt-3 space-y-2">
          {groups.map((g) => (
            <li key={g.groupId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-sm">
                {g.content ? (
                  <>
                    <p className="font-semibold">
                      {g.content.label}: {hebrewDate(g.content.dueDate)} ({relativeDays(g.content.dueDate, today)})
                    </p>
                    <p className="text-muted">
                      אזכיר לך: {g.rows.map((r) => hebrewDate(r.remindOn) + (r.doneAt ? " (טופל)" : "")).join(", ")}
                    </p>
                  </>
                ) : (
                  <p className="text-muted">לא הצלחנו לפענח את התזכורת.</p>
                )}
              </div>
              <button
                type="button"
                className={buttonClass}
                aria-label={`ביטול התזכורת ${g.content?.label ?? ""}`}
                onClick={async () => {
                  try {
                    await deleteReminderGroup(g.groupId);
                    await refresh("התזכורת בוטלה.");
                  } catch (err) {
                    setError(err instanceof ReminderError ? err.message : "המחיקה נכשלה.");
                  }
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                ביטול
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted">מצאנו במסמך תאריכים שכדאי לא לפספס:</p>
          {suggestions.map((s) => (
            <SuggestionCard key={`${s.fieldLabel}|${s.dueDate}`} suggestion={s} today={today} onCreate={create} />
          ))}
        </div>
      )}

      {groups.length === 0 && suggestions.length === 0 && (
        <p className="mt-2 text-sm text-muted">לא מצאנו במסמך תאריך תפוגה, חידוש או סוף אחריות עתידי.</p>
      )}

      <ManualReminder today={today} onCreate={create} />
    </section>
  );
}

function SuggestionCard({
  suggestion,
  today,
  onCreate,
}: {
  suggestion: ReminderSuggestion;
  today: string;
  onCreate: (about: { label: string; dateRole: ReminderSuggestion["dateRole"]; dueDate: string }, offsets: number[]) => Promise<boolean>;
}) {
  const [offsets, setOffsets] = useState<number[]>([...DEFAULT_OFFSETS]);
  const [busy, setBusy] = useState(false);
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="font-semibold">
        {suggestion.fieldLabel}: {hebrewDate(suggestion.dueDate)}{" "}
        <span className="font-normal text-muted">
          ({DATE_ROLE_LABELS[suggestion.dateRole]}, {relativeDays(suggestion.dueDate, today)})
        </span>
      </p>
      <div className="mt-2">
        <OffsetPicker value={offsets} onChange={setOffsets} />
      </div>
      <button
        type="button"
        disabled={busy}
        aria-busy={busy}
        className={`${primaryClass} mt-2`}
        onClick={async () => {
          setBusy(true);
          await onCreate(
            { label: suggestion.fieldLabel, dateRole: suggestion.dateRole, dueDate: suggestion.dueDate },
            offsets,
          );
          setBusy(false);
        }}
      >
        <BellPlus size={16} aria-hidden="true" />
        יצירת תזכורת
      </button>
    </div>
  );
}

function ManualReminder({
  today,
  onCreate,
}: {
  today: string;
  onCreate: (about: { label: string; dateRole: null; dueDate: string }, offsets: number[]) => Promise<boolean>;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState("");
  const [offsets, setOffsets] = useState<number[]>([7]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  if (!open) {
    return (
      <button type="button" className={`${buttonClass} mt-4`} onClick={() => setOpen(true)} aria-expanded={false}>
        <BellPlus size={16} aria-hidden="true" />
        תזכורת אחרת
      </button>
    );
  }

  return (
    <form
      className="mt-4 space-y-3 rounded-xl border border-border p-3"
      aria-labelledby={`${id}-title`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!label.trim()) return setProblem("כתוב על מה להזכיר לך.");
        if (!date || date < today) return setProblem("בחר תאריך מהיום והלאה.");
        setProblem(undefined);
        setBusy(true);
        const ok = await onCreate({ label, dateRole: null, dueDate: date }, offsets);
        setBusy(false);
        if (ok) {
          setOpen(false);
          setLabel("");
          setDate("");
        }
      }}
    >
      <h3 id={`${id}-title`} className="font-semibold">
        תזכורת אחרת
      </h3>
      <div>
        <label htmlFor={`${id}-label`} className="mb-1 block text-sm font-medium">
          על מה להזכיר
        </label>
        <input
          id={`${id}-label`}
          autoFocus
          value={label}
          maxLength={120}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="למשל: להתקשר לחדש את הביטוח"
          className="min-h-11 w-full rounded-xl border border-slate-500 bg-white px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </div>
      <div>
        <label htmlFor={`${id}-date`} className="mb-1 block text-sm font-medium">
          התאריך
        </label>
        <input
          id={`${id}-date`}
          type="date"
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="min-h-11 rounded-xl border border-slate-500 bg-white px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </div>
      <OffsetPicker value={offsets} onChange={setOffsets} legend="מתי להזכיר (ותמיד ביום עצמו אם כל המועדים עברו)" />
      <FormMessage error={problem} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} aria-busy={busy} className={primaryClass}>
          יצירת תזכורת
        </button>
        <button type="button" className={buttonClass} onClick={() => setOpen(false)}>
          ביטול
        </button>
      </div>
    </form>
  );
}
