"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import { useCatalog } from "@/components/catalog/catalog-provider";
import { sortedByName } from "@/lib/catalog/catalog";
import type { DocumentAnalysis, ExtractedField } from "@/lib/ai/analysis-types";
import {
  DocumentError,
  fileKind,
  formatDate,
  formatSize,
  listDocuments,
  loadAnalyses,
  STATUS_LABELS,
  type DocumentItem,
} from "@/lib/documents/client";
import {
  activeFilterCount,
  EMPTY_FILTERS,
  prepare,
  searchLibrary,
  type DateMode,
  type Filters,
  type Match,
  type SearchableDoc,
  type SortOrder,
  type StatusFilter,
} from "@/lib/search/search";

const FILTERS_KEY = "docmind:library-filters";
const VIEW_KEY = "docmind:library-view";
type View = "grid" | "list";

const HIT_LABELS: Record<NonNullable<Match["hit"]>["where"], string> = {
  category: "בקטגוריה",
  tag: "בתגית",
  field: "בפרטים",
  summary: "בסיכום",
  text: "בטקסט המלא",
};

const inputClass =
  "min-h-11 w-full rounded-xl border border-stone-500 bg-white px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
const labelClass = "mb-1 block text-sm font-medium";
const toolButton =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-3 font-medium hover:bg-stone-50";

const localDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" });

const DEADLINE_ROLES = new Set(["expiry", "renewal", "warranty_end", "payment_due"]);

/** Up to two details people search for (policy number, expiry, amount), shown on search results. */
function KeyDetails({ fields, skip }: { fields: ExtractedField[]; skip?: string }) {
  const rank = (f: ExtractedField) =>
    f.kind === "identifier" ? 0 : f.kind === "date" && f.dateRole && DEADLINE_ROLES.has(f.dateRole) ? 1 : f.kind === "amount" ? 2 : 9;
  const picked = fields
    .filter((f) => rank(f) < 9 && !(skip && skip.includes(f.value)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 2);
  if (!picked.length) return null;
  return (
    <span className="mt-2 block space-y-0.5 text-sm text-stone-700">
      {picked.map((f) => (
        <span key={`${f.label}:${f.value}`} className="block">
          <span className="font-medium">{f.label}: </span>
          <bdi>{/^\d{4}-\d{2}-\d{2}$/.test(f.value) ? f.value.split("-").reverse().join(".") : f.value}</bdi>
        </span>
      ))}
    </span>
  );
}

function readStored<T>(storage: "local" | "session", key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = (storage === "local" ? localStorage : sessionStorage).getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function DocumentList() {
  const { key } = useVault();
  const { catalog, categoryName, tagNames } = useCatalog();
  const id = useId();
  const [documents, setDocuments] = useState<DocumentItem[] | null>(null);
  const [analyses, setAnalyses] = useState<Map<string, DocumentAnalysis> | null>(null);
  const [error, setError] = useState<string>();
  // Filters survive a visit to a document and back (this tab only).
  const [filters, setFilters] = useState<Filters>(() =>
    readStored("session", FILTERS_KEY, EMPTY_FILTERS),
  );
  const [view, setView] = useState<View>(() => readStored("local", VIEW_KEY, { v: "grid" as View }).v);
  const [showFilters, setShowFilters] = useState(() => activeFilterCount(filters) > 0);

  useEffect(() => {
    listDocuments(key).then(setDocuments, (err) =>
      setError(err instanceof DocumentError ? err.message : "משהו השתבש. נסה שוב."),
    );
    // Content for search loads in the background; the list is usable before it arrives.
    loadAnalyses(key).then(setAnalyses, () => setAnalyses(new Map()));
  }, [key]);

  useEffect(() => {
    sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
  }, [filters]);
  useEffect(() => {
    localStorage.setItem(VIEW_KEY, JSON.stringify({ v: view }));
  }, [view]);

  const prepared = useMemo(() => {
    if (!documents) return [];
    return documents.map((doc) => {
      const analysis = analyses?.get(doc.id);
      const searchable: SearchableDoc = {
        id: doc.id,
        title: doc.meta?.title ?? "מסמך שלא ניתן לפענח",
        categoryId: doc.meta?.categoryId,
        categoryName: categoryName(doc.meta?.categoryId) ?? doc.meta?.category,
        tagIds: doc.meta?.tagIds ?? [],
        tagNames: tagNames(doc.meta?.tagIds),
        summary: analysis?.summary ?? "",
        fields: analysis?.fields ?? [],
        fullText: analysis?.fullText ?? "",
        uploadedOn: localDay.format(new Date(doc.createdAt)),
        documentDates: (analysis?.fields ?? [])
          .filter((f) => f.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(f.value))
          .map((f) => f.value),
        status: doc.status,
        createdAt: doc.createdAt,
      };
      return prepare(searchable);
    });
  }, [documents, analyses, categoryName, tagNames]);

  const results = useMemo(() => searchLibrary(prepared, filters), [prepared, filters]);
  const byId = useMemo(() => new Map(documents?.map((d) => [d.id, d])), [documents]);

  if (error) return <FormMessage error={error} />;
  if (!documents) {
    return (
      <p role="status" className="py-10 text-center text-muted">
        טוען ומפענח את המסמכים…
      </p>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-stone-500 bg-card px-6 py-14 text-center">
        <FileText size={40} className="text-primary" aria-hidden="true" />
        <p className="mt-4 font-medium">עוד אין כאן מסמכים</p>
        <p className="mt-1 text-sm text-muted">העלה מסמך ראשון, והוא יופיע כאן.</p>
        <Link
          href="/upload"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          <Upload size={18} aria-hidden="true" />
          העלאת מסמך
        </Link>
      </div>
    );
  }

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const filterCount = activeFilterCount(filters);
  const filtering = filterCount > 0 || filters.query.trim() !== "";
  const clearAll = () => setFilters((f) => ({ ...EMPTY_FILTERS, sort: f.sort }));
  const categories = catalog ? sortedByName(catalog.categories) : [];
  const tags = catalog ? sortedByName(catalog.tags) : [];

  return (
    <>
      <search className="mb-4 space-y-3" aria-label="חיפוש וסינון מסמכים">
        <div>
          <label htmlFor={`${id}-q`} className={labelClass}>
            חיפוש
          </label>
          <div className="relative">
            <Search
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 -transtone-y-1/2 text-muted"
            />
            <input
              id={`${id}-q`}
              type="search"
              value={filters.query}
              onChange={(e) => set({ query: e.target.value })}
              placeholder="למשל: ביטוח רכב, מספר פוליסה, שם חברה"
              aria-describedby={`${id}-q-hint`}
              className={`${inputClass} ps-10`}
            />
          </div>
          <p id={`${id}-q-hint`} className="mt-1 text-xs text-muted">
            {analyses
              ? "מחפש בכותרות, בקטגוריות, בתגיות, בפרטים ובטקסט המלא. החיפוש קורה רק במכשיר שלך."
              : "טוען את תוכן המסמכים… בינתיים החיפוש הוא בכותרות, בקטגוריות ובתגיות."}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            aria-controls={`${id}-filters`}
            className={toolButton}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            סינון
            {filterCount > 0 && (
              <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                {filterCount}
                <span className="sr-only"> פעילים</span>
              </span>
            )}
          </button>

          <div className="min-w-40">
            <label htmlFor={`${id}-sort`} className="sr-only">
              מיון
            </label>
            <select
              id={`${id}-sort`}
              value={filters.sort}
              onChange={(e) => set({ sort: e.target.value as SortOrder })}
              className={inputClass}
            >
              <option value="relevance">מיון: הכי מתאימים</option>
              <option value="newest">מיון: החדשים קודם</option>
              <option value="oldest">מיון: הישנים קודם</option>
              <option value="title">מיון: לפי שם</option>
            </select>
          </div>

          <div role="group" aria-label="תצוגה" className="ms-auto flex rounded-xl border border-stone-500 p-0.5">
            {(
              [
                ["grid", "רשת", LayoutGrid],
                ["list", "רשימה", List],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-medium ${
                  view === value ? "bg-primary text-primary-foreground" : "hover:bg-stone-100"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {showFilters && (
          <div
            id={`${id}-filters`}
            className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label htmlFor={`${id}-cat`} className={labelClass}>
                קטגוריה
              </label>
              <select
                id={`${id}-cat`}
                value={filters.categoryId}
                onChange={(e) => set({ categoryId: e.target.value })}
                className={inputClass}
              >
                <option value="">כל הקטגוריות</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="none">ללא קטגוריה</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-tag`} className={labelClass}>
                תגית
              </label>
              <select
                id={`${id}-tag`}
                value={filters.tagId}
                onChange={(e) => set({ tagId: e.target.value })}
                className={inputClass}
              >
                <option value="">כל התגיות</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-status`} className={labelClass}>
                מצב
              </label>
              <select
                id={`${id}-status`}
                value={filters.status}
                onChange={(e) => set({ status: e.target.value as StatusFilter })}
                className={inputClass}
              >
                <option value="">הכול</option>
                <option value="needs_review">ממתינים לסקירה</option>
                <option value="ready">מאושרים</option>
                <option value="pending">לא נותחו או נכשלו</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-date-mode`} className={labelClass}>
                סינון לפי תאריך
              </label>
              <select
                id={`${id}-date-mode`}
                value={filters.dateMode}
                onChange={(e) => set({ dateMode: e.target.value as DateMode })}
                aria-describedby={`${id}-date-hint`}
                className={inputClass}
              >
                <option value="uploaded">תאריך ההעלאה</option>
                <option value="document">תאריך שמופיע במסמך</option>
              </select>
              <p id={`${id}-date-hint`} className="mt-1 text-xs text-muted">
                &quot;תאריך שמופיע במסמך&quot; מוצא, למשל, חוזים שמסתיימים בטווח.
              </p>
            </div>
            <div>
              <label htmlFor={`${id}-from`} className={labelClass}>
                מתאריך
              </label>
              <input
                id={`${id}-from`}
                type="date"
                value={filters.dateFrom}
                max={filters.dateTo || undefined}
                onChange={(e) => set({ dateFrom: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${id}-to`} className={labelClass}>
                עד תאריך
              </label>
              <input
                id={`${id}-to`}
                type="date"
                value={filters.dateTo}
                min={filters.dateFrom || undefined}
                onChange={(e) => set({ dateTo: e.target.value })}
                className={inputClass}
              />
            </div>
            {filtering && (
              <div className="sm:col-span-2 lg:col-span-3">
                <button type="button" onClick={clearAll} className={toolButton}>
                  <X size={18} aria-hidden="true" />
                  ניקוי החיפוש והסינון
                </button>
              </div>
            )}
          </div>
        )}
      </search>

      <p role="status" aria-live="polite" className="mb-3 text-sm text-muted">
        {filtering
          ? `נמצאו ${results.length} מתוך ${documents.length} מסמכים`
          : `${documents.length} מסמכים`}
      </p>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-500 bg-card px-6 py-10 text-center">
          <p className="font-medium">לא נמצאו מסמכים שמתאימים לחיפוש</p>
          <p className="mt-1 text-sm text-muted">נסה מילה אחרת, או נקה את הסינון.</p>
          <button type="button" onClick={clearAll} className={`${toolButton} mt-4`}>
            <X size={18} aria-hidden="true" />
            ניקוי החיפוש והסינון
          </button>
        </div>
      ) : (
        <ul className={view === "grid" ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "space-y-2"}>
          {results.map(({ doc: found, match }) => {
            const doc = byId.get(found.id)!;
            const Icon = fileKind(doc.meta) === "image" ? ImageIcon : FileText;
            const hit = filters.query.trim() ? match.hit : undefined;
            return (
              <li key={doc.id}>
                <Link
                  href={`/documents/${doc.id}`}
                  className={`flex h-full items-start gap-3 rounded-2xl border border-border bg-card transition hover:border-primary ${
                    view === "grid" ? "p-4" : "px-4 py-3"
                  }`}
                >
                  <Icon size={view === "grid" ? 28 : 22} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className={view === "grid" ? "block" : "flex flex-wrap items-baseline gap-x-3"}>
                      <span className="block truncate font-semibold">{found.title}</span>
                      <span className={`${view === "grid" ? "mt-1 block" : ""} text-sm text-muted`}>
                        {formatDate(doc.createdAt)}
                        {doc.meta && ` · ${formatSize(doc.meta.size)}`}
                      </span>
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {found.categoryName && (
                        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                          {found.categoryName}
                        </span>
                      )}
                      {doc.status !== "ready" && (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                          {STATUS_LABELS[doc.status]}
                        </span>
                      )}
                      {found.tagNames.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-stone-400 px-2.5 py-0.5 text-xs text-stone-700"
                        >
                          {tag}
                        </span>
                      ))}
                      {found.tagNames.length > 3 && (
                        <span className="px-1 text-xs text-muted">ועוד {found.tagNames.length - 3}</span>
                      )}
                    </span>
                    {hit && (
                      <span className="mt-2 block text-sm text-stone-700">
                        <span className="font-medium">נמצא {HIT_LABELS[hit.where]}: </span>
                        <bdi>{hit.snippet}</bdi>
                      </span>
                    )}
                    {filters.query.trim() && (
                      <KeyDetails fields={analyses?.get(found.id)?.fields ?? []} skip={hit?.where === "field" ? hit.snippet : undefined} />
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
