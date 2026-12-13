import { createClient } from "@/lib/supabase/client";
import { decryptText, encryptText } from "@/lib/vault/crypto";
import type { DateRole } from "@/lib/ai/analysis-types";
import { localToday, reminderDays } from "@/lib/reminders/logic";

// Reminders, stored one row per notification day. Only the day itself is
// readable on the server; what the reminder is about is encrypted.

/** Encrypted as content_enc. */
export type ReminderContent = {
  /** The field it came from, e.g. "סיום אחריות", or the user's own note. */
  label: string;
  dateRole: DateRole | null;
  dueDate: string;
  /** Days before dueDate this row notifies (0 = on the day). */
  daysBefore: number;
};

export type Reminder = {
  id: string;
  groupId: string;
  documentId: string | null;
  remindOn: string;
  doneAt: string | null;
  /** Null when it could not be decrypted. */
  content: ReminderContent | null;
};

export class ReminderError extends Error {}

/** Fired on window whenever reminders change, so the header bell can refresh. */
export const REMINDERS_CHANGED = "docmind:reminders-changed";
const announce = () => window.dispatchEvent(new Event(REMINDERS_CHANGED));

const context = (id: string) => `reminder:${id}`;
const isMissingTable = (code?: string) => code === "PGRST205" || code === "42P01";
const missingMessage = "טבלת התזכורות עוד לא נוצרה ב-Supabase (צריך להריץ את 0008_reminders.sql).";

type Row = {
  id: string;
  group_id: string;
  document_id: string | null;
  remind_on: string;
  done_at: string | null;
  content_enc: string;
};

export async function listReminders(key: CryptoKey, documentId?: string): Promise<Reminder[]> {
  let q = createClient()
    .from("reminders")
    .select("id,group_id,document_id,remind_on,done_at,content_enc");
  if (documentId) q = q.eq("document_id", documentId);
  const { data, error } = await q.order("remind_on", { ascending: true }).returns<Row[]>();
  if (error) throw new ReminderError(isMissingTable(error.code) ? missingMessage : "לא הצלחנו לטעון את התזכורות.");
  return Promise.all(
    data.map(async (row) => {
      let content: ReminderContent | null = null;
      try {
        content = JSON.parse(await decryptText(key, row.content_enc, context(row.id)));
      } catch {
        content = null;
      }
      return {
        id: row.id,
        groupId: row.group_id,
        documentId: row.document_id,
        remindOn: row.remind_on,
        doneAt: row.done_at,
        content,
      };
    }),
  );
}

/** Creates the reminders for one due date. Returns how many days were scheduled. */
export async function createReminder(
  key: CryptoKey,
  documentId: string | null,
  about: { label: string; dateRole: DateRole | null; dueDate: string },
  offsets: readonly number[],
): Promise<number> {
  const today = localToday();
  const days = reminderDays(about.dueDate, offsets, today);
  if (!days.length) throw new ReminderError("התאריך כבר עבר, אין למה להזכיר.");
  const groupId = crypto.randomUUID();
  const rows = await Promise.all(
    days.map(async (day) => {
      const id = crypto.randomUUID();
      const content: ReminderContent = {
        label: about.label.trim().slice(0, 120) || "תזכורת",
        dateRole: about.dateRole,
        dueDate: about.dueDate,
        daysBefore: Math.max(0, Math.round((Date.parse(about.dueDate) - Date.parse(day)) / 86_400_000)),
      };
      return {
        id,
        group_id: groupId,
        document_id: documentId,
        remind_on: day,
        content_enc: await encryptText(key, JSON.stringify(content), context(id)),
      };
    }),
  );
  const { error } = await createClient().from("reminders").insert(rows);
  if (error) throw new ReminderError(isMissingTable(error.code) ? missingMessage : "יצירת התזכורת נכשלה. נסה שוב.");
  announce();
  return days.length;
}

export async function markDone(ids: string[]) {
  const { error } = await createClient()
    .from("reminders")
    .update({ done_at: new Date().toISOString() })
    .in("id", ids);
  if (error) throw new ReminderError("העדכון נכשל. נסה שוב.");
  announce();
}

export async function deleteReminderGroup(groupId: string) {
  const { error } = await createClient().from("reminders").delete().eq("group_id", groupId);
  if (error) throw new ReminderError("המחיקה נכשלה. נסה שוב.");
  announce();
}

/** How many reminders are due today or earlier and not done. Needs no vault key. */
export async function countDue(): Promise<number> {
  const { count, error } = await createClient()
    .from("reminders")
    .select("id", { count: "exact", head: true })
    .is("done_at", null)
    .lte("remind_on", localToday());
  if (error) return 0;
  return count ?? 0;
}

/** Groups rows created together; each group is one due date. Sorted by due date. */
export function groupReminders(reminders: Reminder[]) {
  const groups = new Map<string, Reminder[]>();
  for (const r of reminders) groups.set(r.groupId, [...(groups.get(r.groupId) ?? []), r]);
  return [...groups.values()]
    .map((rows) => ({ groupId: rows[0].groupId, documentId: rows[0].documentId, rows, content: rows.find((r) => r.content)?.content ?? null }))
    .sort((a, b) => (a.content?.dueDate ?? "").localeCompare(b.content?.dueDate ?? ""));
}
