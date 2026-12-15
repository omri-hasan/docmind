"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useCatalog } from "@/components/catalog/catalog-provider";
import { TagEditor } from "@/components/catalog/tag-editor";
import { useVault } from "@/components/vault/vault-provider";
import {
  CONFIDENCE_LABELS,
  confidenceLevel,
  DATE_ROLE_LABELS,
  FIELD_KIND_LABELS,
  type DateRole,
  type DocumentAnalysis,
  type ExtractedField,
  type FieldKind,
} from "@/lib/ai/analysis-types";
import {
  CatalogError,
  cleanName,
  ensureEntries,
  ensureEntry,
  findById,
  findByName,
  sortedByName,
  type Catalog,
} from "@/lib/catalog/catalog";
import { DocumentError, saveReview, type DocumentItem } from "@/lib/documents/client";

const NEW_CATEGORY = "__new__";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

type Row = ExtractedField & { uid: string };

const inputClass =
  "min-h-11 w-full rounded-xl border border-stone-500 bg-white px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
const labelClass = "mb-1 block text-sm font-medium";
const secondaryButton =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-4 font-medium hover:bg-stone-50 disabled:opacity-60";

let uidCounter = 0;
const newUid = () => `row-${++uidCounter}`;

function initialCategory(catalog: Catalog, doc: DocumentItem) {
  const confirmed = findById(catalog.categories, doc.meta?.categoryId);
  if (confirmed) return { choice: confirmed.id, newName: "" };
  const suggested = doc.meta?.category ?? doc.analysis?.category ?? "";
  if (!cleanName(suggested)) return { choice: "", newName: "" };
  const match = findByName(catalog.categories, suggested);
  return match ? { choice: match.id, newName: "" } : { choice: NEW_CATEGORY, newName: suggested };
}

export function ReviewForm({
  doc,
  editing,
  onSaved,
  onCancel,
}: {
  doc: DocumentItem;
  /** True when changing an already-reviewed document (shows "ביטול"). */
  editing: boolean;
  onSaved: (item: DocumentItem) => void;
  onCancel: () => void;
}) {
  const { catalog, error: catalogError, save, tagNames } = useCatalog();

  if (catalogError) return <FormMessage error={catalogError} />;
  if (!catalog) {
    return (
      <p role="status" className="mt-6 text-muted">
        טוען קטגוריות ותגיות…
      </p>
    );
  }
  if (!doc.meta) return <FormMessage error="לא הצלחנו לפענח את פרטי המסמך, ולכן אי אפשר לערוך אותו." />;

  return (
    <ReviewFormInner
      doc={doc}
      editing={editing}
      catalog={catalog}
      initialTags={doc.meta.tagIds ? tagNames(doc.meta.tagIds) : (doc.analysis?.tags ?? [])}
      saveCatalog={save}
      onSaved={onSaved}
      onCancel={onCancel}
    />
  );
}

function ReviewFormInner({
  doc,
  editing,
  catalog,
  initialTags,
  saveCatalog,
  onSaved,
  onCancel,
}: {
  doc: DocumentItem;
  editing: boolean;
  catalog: Catalog;
  initialTags: string[];
  saveCatalog: (next: Catalog) => Promise<void>;
  onSaved: (item: DocumentItem) => void;
  onCancel: () => void;
}) {
  const { key } = useVault();
  const formId = useId();
  const analysis = doc.analysis;
  const meta = doc.meta!;

  const [title, setTitle] = useState(meta.title);
  const initial = initialCategory(catalog, doc);
  const [categoryChoice, setCategoryChoice] = useState(initial.choice);
  const [newCategory, setNewCategory] = useState(initial.newName);
  const [tags, setTags] = useState(initialTags);
  const [summary, setSummary] = useState(analysis?.summary ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    (analysis?.fields ?? []).map((f) => ({ ...f, uid: newUid() })),
  );
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const setFocusTarget = (target: string) => {
    pendingFocus.current = target;
  };

  // Move focus once the DOM has updated (new row, new-category input, error).
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target === "add") addButton.current?.focus();
    else document.getElementById(target)?.focus();
  });

  const fieldId = (uid: string, part: string) => `${formId}-${uid}-${part}`;
  const lowCount = rows.filter((r) => !r.confirmed && confidenceLevel(r.confidence) === "low").length;

  function updateRow(uid: string, patch: Partial<ExtractedField>) {
    setRows((current) =>
      current.map((row) => {
        if (row.uid !== uid) return row;
        const next = { ...row, ...patch };
        if (patch.kind && patch.kind !== row.kind) {
          // A date needs YYYY-MM-DD; keep the value only if it still fits.
          if (patch.kind === "date" && !ISO_DATE.test(next.value)) next.value = "";
          next.dateRole = patch.kind === "date" ? (row.dateRole ?? "other") : null;
        }
        return next;
      }),
    );
  }

  function addRow() {
    const uid = newUid();
    setRows((current) => [
      ...current,
      { uid, label: "", value: "", kind: "text", dateRole: null, confidence: 1, confirmed: true },
    ]);
    setFocusTarget(fieldId(uid, "label"));
  }

  function removeRow(uid: string) {
    setRows((current) => current.filter((r) => r.uid !== uid));
    setFocusTarget("add");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(undefined);

    // Not cleanName(): that one is for category/tag names and stops at 40 characters.
    const cleanTitle = title.replace(/\s+/g, " ").trim().slice(0, 80);
    if (!cleanTitle) return setError("צריך כותרת למסמך. כתוב שם קצר שתזהה ברשימה.");
    if (categoryChoice === NEW_CATEGORY && !cleanName(newCategory)) {
      setFocusTarget(`${formId}-new-category`);
      return setError("כתוב שם לקטגוריה החדשה, או בחר קטגוריה מהרשימה.");
    }

    const kept = rows.filter((r) => r.label.trim() || r.value.trim());
    const missingLabel = kept.find((r) => !r.label.trim());
    if (missingLabel) {
      setFocusTarget(fieldId(missingLabel.uid, "label"));
      return setError("לכל פרט צריך שם (למשל \"מספר פוליסה\"). השלם את השם או מחק את הפרט.");
    }
    const missingValue = kept.find((r) => !r.value.trim());
    if (missingValue) {
      setFocusTarget(fieldId(missingValue.uid, "value"));
      return setError(`לפרט "${missingValue.label.trim()}" חסר ערך. השלם אותו או מחק את הפרט.`);
    }

    setSaving(true);
    try {
      let next = catalog;
      let categoryId: string | undefined;
      if (categoryChoice === NEW_CATEGORY) {
        const added = ensureEntry(next.categories, newCategory);
        next = { ...next, categories: added.list };
        categoryId = added.id;
      } else if (categoryChoice) {
        categoryId = categoryChoice;
      }
      const tagResult = ensureEntries(next.tags, tags);
      next = { ...next, tags: tagResult.list };
      if (next !== catalog) await saveCatalog(next);

      const categoryName = categoryId ? (findById(next.categories, categoryId)?.name ?? "") : "";
      const fields: ExtractedField[] = kept.map((row) => ({
        label: row.label.trim().slice(0, 80),
        value: row.value.trim().slice(0, 500),
        kind: row.kind,
        dateRole: row.kind === "date" ? (row.dateRole ?? "other") : null,
        confidence: row.confidence,
        confirmed: true,
      }));
      const nextAnalysis: DocumentAnalysis = {
        title: cleanTitle,
        category: categoryName,
        summary: summary.trim().slice(0, 1200),
        fields,
        tags: tagResult.ids.map((id) => findById(next.tags, id)?.name ?? "").filter(Boolean),
        fullText: analysis?.fullText ?? "",
        analyzedAt: analysis?.analyzedAt ?? "",
      };
      const nextMeta = {
        ...meta,
        title: cleanTitle,
        categoryId,
        tagIds: tagResult.ids,
        category: undefined,
      };
      onSaved(await saveReview(key, doc, nextMeta, nextAnalysis));
    } catch (err) {
      setError(
        err instanceof DocumentError || err instanceof CatalogError
          ? err.message
          : "השמירה נכשלה. נסה שוב.",
      );
      setSaving(false);
    }
  }

  const categories = sortedByName(catalog.categories);

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${formId}-heading`}
      className="mt-6 space-y-6 rounded-2xl border border-border bg-card p-5"
    >
      <div>
        <h2 id={`${formId}-heading`} className="text-lg font-bold">
          {editing ? "עריכת פרטי המסמך" : "סקירה ואישור"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {analysis
            ? "בדוק את מה ש-Claude מצא, תקן מה שצריך, ולחץ \"אישור ושמירה\"."
            : "מלא את פרטי המסמך בעצמך. אפשר להוסיף כמה פרטים שתרצה."}
        </p>
        {lowCount > 0 && (
          <p className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            {lowCount === 1
              ? "פרט אחד מסומן בביטחון נמוך. כדאי לבדוק אותו מול המסמך."
              : `${lowCount} פרטים מסומנים בביטחון נמוך. כדאי לבדוק אותם מול המסמך.`}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${formId}-title`} className={labelClass}>
          כותרת
        </label>
        <input
          id={`${formId}-title`}
          value={title}
          maxLength={80}
          required
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-category`} className={labelClass}>
            קטגוריה
          </label>
          <select
            id={`${formId}-category`}
            value={categoryChoice}
            onChange={(e) => {
              setCategoryChoice(e.target.value);
              if (e.target.value === NEW_CATEGORY) setFocusTarget(`${formId}-new-category`);
            }}
            className={inputClass}
          >
            <option value="">ללא קטגוריה</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ קטגוריה חדשה…</option>
          </select>
        </div>
        {categoryChoice === NEW_CATEGORY && (
          <div>
            <label htmlFor={`${formId}-new-category`} className={labelClass}>
              שם הקטגוריה החדשה
            </label>
            <input
              id={`${formId}-new-category`}
              value={newCategory}
              maxLength={40}
              aria-describedby={`${formId}-new-category-hint`}
              onChange={(e) => setNewCategory(e.target.value)}
              className={inputClass}
            />
            <p id={`${formId}-new-category-hint`} className="mt-1 text-xs text-muted">
              {doc.analysis?.category && newCategory === doc.analysis.category
                ? "Claude הציע קטגוריה שעוד אין לך. אפשר לשנות את השם או לבחור קטגוריה קיימת."
                : "הקטגוריה תישמר ותופיע ברשימה גם למסמכים הבאים."}
            </p>
          </div>
        )}
      </div>

      <TagEditor tags={tags} onChange={setTags} suggestions={catalog.tags.map((t) => t.name)} />

      <div>
        <label htmlFor={`${formId}-summary`} className={labelClass}>
          סיכום <span className="font-normal text-muted">(לא חובה)</span>
        </label>
        <textarea
          id={`${formId}-summary`}
          value={summary}
          rows={3}
          maxLength={1200}
          onChange={(e) => setSummary(e.target.value)}
          className={`${inputClass} leading-relaxed`}
        />
      </div>

      <fieldset>
        <legend className="text-base font-semibold">פרטים עיקריים</legend>
        {rows.length === 0 && <p className="mt-2 text-sm text-muted">אין פרטים. אפשר להוסיף בכפתור למטה.</p>}
        <ul className="mt-2 space-y-3">
          {rows.map((row, index) => {
            const low = !row.confirmed && confidenceLevel(row.confidence) === "low";
            const name = row.label.trim() || `פרט ${index + 1}`;
            return (
              <li
                key={row.uid}
                className={`rounded-xl border p-3 ${low ? "border-amber-600 bg-amber-50" : "border-border"}`}
              >
                <div role="group" aria-label={name} className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={fieldId(row.uid, "label")} className={labelClass}>
                      שם הפרט
                    </label>
                    <input
                      id={fieldId(row.uid, "label")}
                      value={row.label}
                      maxLength={80}
                      onChange={(e) => updateRow(row.uid, { label: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={fieldId(row.uid, "value")} className={labelClass}>
                      ערך
                    </label>
                    <input
                      id={fieldId(row.uid, "value")}
                      type={row.kind === "date" ? "date" : "text"}
                      value={row.value}
                      maxLength={500}
                      onChange={(e) => updateRow(row.uid, { value: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={fieldId(row.uid, "kind")} className={labelClass}>
                      סוג
                    </label>
                    <select
                      id={fieldId(row.uid, "kind")}
                      value={row.kind}
                      onChange={(e) => updateRow(row.uid, { kind: e.target.value as FieldKind })}
                      className={inputClass}
                    >
                      {Object.entries(FIELD_KIND_LABELS).map(([value, text]) => (
                        <option key={value} value={value}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </div>
                  {row.kind === "date" && (
                    <div>
                      <label htmlFor={fieldId(row.uid, "role")} className={labelClass}>
                        משמעות התאריך
                      </label>
                      <select
                        id={fieldId(row.uid, "role")}
                        value={row.dateRole ?? "other"}
                        aria-describedby={fieldId(row.uid, "role-hint")}
                        onChange={(e) => updateRow(row.uid, { dateRole: e.target.value as DateRole })}
                        className={inputClass}
                      >
                        {Object.entries(DATE_ROLE_LABELS).map(([value, text]) => (
                          <option key={value} value={value}>
                            {text}
                          </option>
                        ))}
                      </select>
                      <p id={fieldId(row.uid, "role-hint")} className="mt-1 text-xs text-muted">
                        תפוגה, חידוש, סיום אחריות ומועד תשלום ישמשו בהמשך לתזכורות.
                      </p>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {!row.confirmed && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs ${low ? "text-amber-900" : "text-muted"}`}
                    >
                      {low && <AlertTriangle size={14} aria-hidden="true" />}
                      {CONFIDENCE_LABELS[confidenceLevel(row.confidence)]}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeRow(row.uid)}
                    aria-label={`מחיקת הפרט ${name}`}
                    className="ms-auto inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm text-red-800 hover:bg-red-50"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    מחיקה
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <button ref={addButton} type="button" onClick={addRow} className={`${secondaryButton} mt-3`}>
          <Plus size={18} aria-hidden="true" />
          הוספת פרט
        </button>
      </fieldset>

      {/* Stays at the bottom of the screen while scrolling through many fields,
          above the mobile tab bar (3.5rem + the phone's safe area). */}
      <div className="sticky bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-[5] -mx-5 -mb-5 space-y-3 rounded-b-2xl border-t border-border bg-card/95 px-5 py-4 backdrop-blur md:bottom-0">
        <FormMessage error={error} />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            aria-busy={saving}
            className="min-h-11 rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "שומר…" : "אישור ושמירה"}
          </button>
          {editing && (
            <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
              ביטול
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
