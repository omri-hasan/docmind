"use client";

import { AlertTriangle, CheckCircle2, CircleDot, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { FormMessage } from "@/components/form";
import {
  CONFIDENCE_LABELS,
  confidenceLevel,
  DATE_ROLE_LABELS,
  type DocumentAnalysis,
  type ExtractedField,
} from "@/lib/ai/analysis-types";
import type { DocumentStatus } from "@/lib/documents/client";

function formatValue(field: ExtractedField) {
  if (field.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(field.value)) {
    const date = new Date(`${field.value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(date);
    }
  }
  return field.value;
}

function Confidence({ value }: { value: number }) {
  const level = confidenceLevel(value);
  const Icon = level === "high" ? CheckCircle2 : level === "medium" ? CircleDot : AlertTriangle;
  const color =
    level === "high" ? "text-emerald-800" : level === "medium" ? "text-slate-700" : "text-amber-800";
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${color}`}>
      <Icon size={14} aria-hidden="true" />
      {CONFIDENCE_LABELS[level]}
    </span>
  );
}

const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 bg-card px-4 font-medium hover:bg-slate-50 disabled:opacity-60";

export function AnalysisPanel({
  analysis,
  status,
  running,
  error,
  announcement,
  onAnalyze,
}: {
  analysis: DocumentAnalysis | null | undefined;
  status: DocumentStatus;
  running: boolean;
  error?: string;
  announcement: string;
  onAnalyze: () => void;
}) {
  const interrupted = !running && !error && status === "processing";
  const failedBefore = !running && !error && status === "failed" && !analysis;

  return (
    <section aria-labelledby="analysis-heading" className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 id="analysis-heading" className="flex items-center gap-2 text-lg font-bold">
        <Sparkles size={20} aria-hidden="true" className="text-primary" />
        מה Claude מצא במסמך
      </h2>

      {/* Announces start and end of analysis to screen readers. */}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {running && (
        <div className="mt-4 flex items-start gap-3 text-muted">
          <Loader2 size={20} aria-hidden="true" className="mt-0.5 shrink-0 animate-spin" />
          <p>
            Claude קורא את המסמך, מסווג אותו ומחלץ את הפרטים החשובים. זה לוקח בדרך כלל חצי דקה עד דקה.
            המסמך מפוענח רק במכשיר שלך ונשלח לניתוח חד-פעמי, בלי שנשמר בשרת.
          </p>
        </div>
      )}

      {error && (
        <div className="mt-4 space-y-3">
          <FormMessage error={error} />
          <button type="button" onClick={onAnalyze} className={buttonClass}>
            <RefreshCw size={18} aria-hidden="true" />
            ניסיון נוסף
          </button>
        </div>
      )}

      {(interrupted || failedBefore) && (
        <div className="mt-4 space-y-3">
          <p className="text-muted">
            {interrupted ? "הניתוח נעצר באמצע (אולי הדף נסגר)." : "הניתוח הקודם נכשל."}
          </p>
          <button type="button" onClick={onAnalyze} className={buttonClass}>
            <RefreshCw size={18} aria-hidden="true" />
            ניתוח מחדש
          </button>
        </div>
      )}

      {analysis && !running && (
        <div className="mt-4 space-y-5">
          <p>
            <span className="text-muted">קטגוריה מוצעת: </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium">
              {analysis.category || "ללא"}
            </span>
          </p>

          <div>
            <h3 className="font-semibold">סיכום</h3>
            <p className="mt-1 leading-relaxed">{analysis.summary}</p>
          </div>

          {analysis.fields.length > 0 && (
            <div>
              <h3 className="font-semibold">פרטים עיקריים</h3>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                {analysis.fields.map((field, i) => {
                  const low = confidenceLevel(field.confidence) === "low";
                  return (
                    <div
                      key={`${field.label}-${i}`}
                      className={`rounded-xl border p-3 ${low ? "border-amber-600 bg-amber-50" : "border-border"}`}
                    >
                      <dt className="text-sm text-muted">
                        {field.label}
                        {field.dateRole && field.dateRole !== "other" && (
                          <span className="ms-1">({DATE_ROLE_LABELS[field.dateRole]})</span>
                        )}
                      </dt>
                      <dd className="mt-0.5 font-medium break-words">
                        <bdi>{formatValue(field)}</bdi>
                      </dd>
                      <dd className="mt-1">
                        <Confidence value={field.confidence} />
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}

          {analysis.tags.length > 0 && (
            <div>
              <h3 className="font-semibold">תגיות מוצעות</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {analysis.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-slate-500 px-3 py-1 text-sm">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.fullText && (
            <details className="rounded-xl border border-border p-3">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                הטקסט המלא של המסמך
              </summary>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{analysis.fullText}</p>
            </details>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted">
              Claude יכול לטעות. בשלב הבא אפשר יהיה לאשר ולתקן כל פרט.
            </p>
            <button type="button" onClick={onAnalyze} className={`${buttonClass} ms-auto text-sm`}>
              <RefreshCw size={16} aria-hidden="true" />
              ניתוח מחדש
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
