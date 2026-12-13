import type { ExtractedField } from "@/lib/ai/analysis-types";

/** A field value as people read it: ISO dates become Hebrew long dates. */
export function formatFieldValue(field: Pick<ExtractedField, "kind" | "value">) {
  if (field.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(field.value)) {
    const date = new Date(`${field.value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(date);
    }
  }
  return field.value;
}
