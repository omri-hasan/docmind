// Shared between the browser and the /api/analyze route. No runtime dependencies,
// so importing it from client code stays cheap.

/**
 * Vercel rejects request bodies above ~4.5 MB, so files sent for analysis stay
 * under 4 MB. Images are shrunk in the browser first (Claude downsizes anything
 * larger than ~1568px anyway), so in practice only large PDFs hit this limit.
 */
export const MAX_ANALYZE_BYTES = 4 * 1024 * 1024;
export const ANALYZE_IMAGE_MAX_EDGE = 1568;

export const DEFAULT_CATEGORIES = [
  "חוזים והסכמים",
  "ביטוח",
  "קבלות וחשבוניות",
  "תלושי שכר",
  "אחריות ומוצרים",
  "בנק ופיננסים",
  "מיסים",
  "בריאות",
  "רכב",
  "דיור",
  "לימודים",
  "מסמכים אישיים",
  "אחר",
] as const;

export type FieldKind = "date" | "amount" | "number" | "party" | "identifier" | "text";

export type DateRole =
  | "expiry"
  | "renewal"
  | "warranty_end"
  | "payment_due"
  | "start"
  | "issue"
  | "other";

export type ExtractedField = {
  label: string;
  /** For `date` fields: YYYY-MM-DD. Otherwise a display string. */
  value: string;
  kind: FieldKind;
  /** Only for `date` fields. */
  dateRole: DateRole | null;
  /** 0–1. Fields the user added by hand have confidence 1. */
  confidence: number;
  /** True once the user reviewed and saved the field. */
  confirmed?: boolean;
};

export type DocumentAnalysis = {
  title: string;
  category: string;
  summary: string;
  fields: ExtractedField[];
  tags: string[];
  fullText: string;
  analyzedAt: string;
};

export const DATE_ROLE_LABELS: Record<DateRole, string> = {
  expiry: "תאריך תפוגה",
  renewal: "תאריך חידוש",
  warranty_end: "סיום אחריות",
  payment_due: "מועד תשלום",
  start: "תאריך התחלה",
  issue: "תאריך הנפקה",
  other: "תאריך",
};

export const FIELD_KIND_LABELS: Record<FieldKind, string> = {
  text: "טקסט",
  date: "תאריך",
  amount: "סכום",
  number: "מספר",
  party: "אדם או גוף",
  identifier: "מספר מזהה",
};

export type ConfidenceLevel = "high" | "medium" | "low";

export function confidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= 0.85) return "high";
  if (confidence >= 0.6) return "medium";
  return "low";
}

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  high: "ביטחון גבוה",
  medium: "ביטחון בינוני",
  low: "ביטחון נמוך, כדאי לבדוק",
};
