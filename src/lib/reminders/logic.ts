import type { DateRole, ExtractedField } from "../ai/analysis-types.ts";

// Pure reminder logic (no browser or server APIs), so it can be unit tested.
// Dates are local calendar days as "YYYY-MM-DD".

/** Date roles that are worth a reminder before they arrive. */
export const REMINDER_ROLES: DateRole[] = ["expiry", "renewal", "warranty_end", "payment_due"];

/** Days before the due date, offered by default. */
export const DEFAULT_OFFSETS = [30, 7] as const;
export const OFFSET_CHOICES = [60, 30, 14, 7, 1] as const;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (value: string) => ISO.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** Today's date in the user's own time zone. */
export function localToday(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

export type ReminderSuggestion = { fieldLabel: string; dateRole: DateRole; dueDate: string };

/** Future expiry-like dates in a document's fields, soonest first, without duplicates. */
export function suggestReminders(fields: ExtractedField[], today: string): ReminderSuggestion[] {
  const seen = new Set<string>();
  return fields
    .filter(
      (f) =>
        f.kind === "date" &&
        f.dateRole !== null &&
        REMINDER_ROLES.includes(f.dateRole) &&
        isIsoDate(f.value) &&
        f.value > today,
    )
    .map((f) => ({ fieldLabel: f.label, dateRole: f.dateRole as DateRole, dueDate: f.value }))
    .filter((s) => {
      const key = `${s.fieldLabel}|${s.dueDate}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/**
 * The days to notify for a due date: `offsets` days before it, skipping days
 * already past. If every day is past but the due date is still ahead (or today),
 * notify today. Returns sorted, unique days; empty if the due date has passed.
 */
export function reminderDays(dueDate: string, offsets: readonly number[], today: string): string[] {
  if (!isIsoDate(dueDate) || dueDate < today) return [];
  const days = [...new Set(offsets.filter((n) => n >= 0).map((n) => addDays(dueDate, -n)))]
    .filter((day) => day >= today)
    .sort();
  return days.length ? days : [today];
}

/** "היום", "מחר", "בעוד 5 ימים", "לפני 3 ימים". */
export function relativeDays(dueDate: string, today: string) {
  const n = daysBetween(today, dueDate);
  if (n === 0) return "היום";
  if (n === 1) return "מחר";
  if (n === -1) return "אתמול";
  if (n === 2) return "בעוד יומיים";
  if (n > 0) return `בעוד ${n} ימים`;
  return n === -2 ? "לפני יומיים" : `לפני ${-n} ימים`;
}

export function offsetLabel(days: number) {
  if (days === 1) return "יום לפני";
  if (days === 7) return "שבוע לפני";
  if (days === 14) return "שבועיים לפני";
  if (days === 30) return "חודש לפני";
  if (days === 60) return "חודשיים לפני";
  return `${days} ימים לפני`;
}
