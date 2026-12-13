import { test } from "node:test";
import assert from "node:assert/strict";
import type { ExtractedField } from "../ai/analysis-types.ts";
import {
  addDays,
  daysBetween,
  localToday,
  relativeDays,
  reminderDays,
  suggestReminders,
} from "./logic.ts";

const field = (label: string, value: string, dateRole: ExtractedField["dateRole"], kind: ExtractedField["kind"] = "date"): ExtractedField => ({
  label,
  value,
  kind,
  dateRole,
  confidence: 0.9,
});

test("date helpers cross months, years and leap days", () => {
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2026-12-13", "2027-01-12"), 30);
  assert.equal(localToday(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
});

test("suggests only future expiry-like dates, soonest first, without duplicates", () => {
  const today = "2026-12-13";
  const result = suggestReminders(
    [
      field("סיום אחריות", "2028-01-10", "warranty_end"),
      field("תאריך תפוגה", "2027-03-15", "expiry"),
      field("תאריך תפוגה", "2027-03-15", "expiry"), // duplicate
      field("תאריך הנפקה", "2027-05-01", "issue"), // not an expiry role
      field("מועד תשלום", "2026-12-01", "payment_due"), // past
      field("תאריך חידוש", "15/03/2027", "renewal"), // not ISO
      field("פוליסה", "2027-01-01", "expiry", "text"), // not a date field
    ],
    today,
  );
  assert.deepEqual(
    result.map((s) => s.dueDate),
    ["2027-03-15", "2028-01-10"],
  );
});

test("reminder days skip past days and fall back to today", () => {
  const today = "2026-12-13";
  assert.deepEqual(reminderDays("2027-03-15", [30, 7], today), ["2027-02-13", "2027-03-08"]);
  // 30 days before is already past: only the 7-day reminder.
  assert.deepEqual(reminderDays("2026-12-30", [30, 7], today), ["2026-12-23"]);
  // Due in 3 days: both offsets past, so notify today.
  assert.deepEqual(reminderDays("2026-12-16", [30, 7], today), [today]);
  // Due today still notifies; a past due date does not.
  assert.deepEqual(reminderDays(today, [7], today), [today]);
  assert.deepEqual(reminderDays("2026-12-12", [7], today), []);
  // Duplicate offsets collapse.
  assert.deepEqual(reminderDays("2027-03-15", [7, 7], today), ["2027-03-08"]);
});

test("relative days read naturally in Hebrew", () => {
  const today = "2026-12-13";
  assert.equal(relativeDays(today, today), "היום");
  assert.equal(relativeDays("2026-12-14", today), "מחר");
  assert.equal(relativeDays("2026-12-15", today), "בעוד יומיים");
  assert.equal(relativeDays("2026-12-20", today), "בעוד 7 ימים");
  assert.equal(relativeDays("2026-12-10", today), "לפני 3 ימים");
});
