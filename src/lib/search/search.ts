// Library search and filters. Runs entirely in the browser on decrypted data,
// so neither the documents nor the search terms ever reach the server.
// Pure functions only, unit-tested with `npm test`.

export type SearchableDoc = {
  id: string;
  title: string;
  categoryId?: string;
  categoryName?: string;
  tagIds: string[];
  tagNames: string[];
  summary: string;
  fields: { label: string; value: string }[];
  fullText: string;
  /** Upload date in the user's time zone, YYYY-MM-DD. */
  uploadedOn: string;
  /** Every date found in the document's fields, YYYY-MM-DD. */
  documentDates: string[];
  status: "uploaded" | "processing" | "needs_review" | "ready" | "failed";
  createdAt: string;
};

export type StatusFilter = "" | "needs_review" | "ready" | "pending";
export type DateMode = "uploaded" | "document";
export type SortOrder = "relevance" | "newest" | "oldest" | "title";

export type Filters = {
  query: string;
  /** "" = all, "none" = documents without a category, otherwise a category id. */
  categoryId: string;
  tagId: string;
  status: StatusFilter;
  dateMode: DateMode;
  dateFrom: string;
  dateTo: string;
  sort: SortOrder;
};

export const EMPTY_FILTERS: Filters = {
  query: "",
  categoryId: "",
  tagId: "",
  status: "",
  dateMode: "uploaded",
  dateFrom: "",
  dateTo: "",
  sort: "relevance",
};

export function activeFilterCount(f: Filters) {
  return [f.categoryId, f.tagId, f.status, f.dateFrom || f.dateTo].filter(Boolean).length;
}

// ── Hebrew-aware text normalization ─────────────────────────────────────────

const NIQQUD = /[֑-ׇ]/g;
const FINAL_LETTERS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const QUOTES = /["'`״׳]/g;

/**
 * Lowercases, removes niqqud and quote marks (ת"ז → תז), and maps final
 * letters to their regular form, so "פוליסה" also matches "הפוליסות" and
 * "ביטוח רכב" matches "ביטוחי רכב". Matching is by substring, which also
 * covers Hebrew prefixes like ה, ב, ל, ו, ש.
 */
export function normalize(text: string) {
  return text
    .toLocaleLowerCase("he")
    .replace(NIQQUD, "")
    .replace(QUOTES, "")
    .replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c])
    .replace(/\s+/g, " ")
    .trim();
}

/** Also drops separators, so "123-456 7" matches "1234567". */
const compact = (normalized: string) => normalized.replace(/[\s\-–—./\\,:]/g, "");

// ── Prepared index ──────────────────────────────────────────────────────────

type Section = {
  where: "title" | "category" | "tag" | "field" | "summary" | "text";
  weight: number;
  original: string;
  normalized: string;
  compact: string;
};

export type PreparedDoc = { doc: SearchableDoc; sections: Section[] };

function section(where: Section["where"], weight: number, original: string): Section {
  const normalized = normalize(original);
  return { where, weight, original, normalized, compact: compact(normalized) };
}

/** Normalizes a document once, so each keystroke only compares strings. */
export function prepare(doc: SearchableDoc): PreparedDoc {
  const sections: Section[] = [section("title", 10, doc.title)];
  if (doc.categoryName) sections.push(section("category", 6, doc.categoryName));
  for (const tag of doc.tagNames) sections.push(section("tag", 6, tag));
  for (const f of doc.fields) sections.push(section("field", 5, `${f.label}: ${f.value}`));
  if (doc.summary) sections.push(section("summary", 3, doc.summary));
  if (doc.fullText) sections.push(section("text", 1, doc.fullText));
  return { doc, sections };
}

export type Match = {
  score: number;
  /** Where the best non-title match was, for showing "נמצא ב…". */
  hit?: { where: Exclude<Section["where"], "title">; snippet: string };
};

export function queryTerms(query: string) {
  return normalize(query).split(" ").filter(Boolean);
}

function contains(s: Section, term: string) {
  if (s.normalized.includes(term)) return true;
  // Numbers: ignore spaces, dashes, dots and slashes on both sides.
  return /\d/.test(term) && compact(term).length > 0 && s.compact.includes(compact(term));
}

function snippet(original: string, term: string, radius = 50) {
  const text = original.replace(/\s+/g, " ").trim();
  if (text.length <= radius * 2) return text;
  // Length-preserving normalization, so the index maps back to the original.
  const lowered = text.toLocaleLowerCase("he").replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c]);
  const at = Math.max(0, lowered.indexOf(term));
  const start = Math.max(0, at - radius);
  const end = Math.min(text.length, at + term.length + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/** Every term must appear somewhere in the document. Returns null if not. */
export function matchDocument(prepared: PreparedDoc, terms: string[]): Match | null {
  if (terms.length === 0) return { score: 0 };
  let score = 0;
  let hit: Match["hit"];
  let hitWeight = -1;
  for (const term of terms) {
    let best: Section | undefined;
    for (const s of prepared.sections) {
      if ((!best || s.weight > best.weight) && contains(s, term)) best = s;
    }
    if (!best) return null;
    score += best.weight;
    // Prefer showing a match from somewhere other than the (visible) title.
    const other = prepared.sections
      .filter((s) => s.where !== "title" && contains(s, term))
      .sort((a, b) => b.weight - a.weight)[0];
    if (other && other.weight > hitWeight && best.where !== "title") {
      hitWeight = other.weight;
      hit = { where: other.where as Exclude<Section["where"], "title">, snippet: snippet(other.original, term) };
    }
  }
  return { score, hit };
}

// ── Filters and sorting ─────────────────────────────────────────────────────

function inRange(date: string, from: string, to: string) {
  return (!from || date >= from) && (!to || date <= to);
}

export function passesFilters(doc: SearchableDoc, f: Filters) {
  if (f.categoryId === "none" ? doc.categoryId : f.categoryId && doc.categoryId !== f.categoryId) {
    return false;
  }
  if (f.tagId && !doc.tagIds.includes(f.tagId)) return false;
  if (f.status === "pending" && (doc.status === "ready" || doc.status === "needs_review")) return false;
  if (f.status && f.status !== "pending" && doc.status !== f.status) return false;
  if (f.dateFrom || f.dateTo) {
    if (f.dateMode === "uploaded" && !inRange(doc.uploadedOn, f.dateFrom, f.dateTo)) return false;
    if (f.dateMode === "document" && !doc.documentDates.some((d) => inRange(d, f.dateFrom, f.dateTo))) {
      return false;
    }
  }
  return true;
}

export type SearchResult = { doc: SearchableDoc; match: Match };

export function searchLibrary(prepared: PreparedDoc[], f: Filters): SearchResult[] {
  const terms = queryTerms(f.query);
  const results: SearchResult[] = [];
  for (const p of prepared) {
    if (!passesFilters(p.doc, f)) continue;
    const match = matchDocument(p, terms);
    if (match) results.push({ doc: p.doc, match });
  }
  const newest = (a: SearchResult, b: SearchResult) => b.doc.createdAt.localeCompare(a.doc.createdAt);
  const order: Record<SortOrder, (a: SearchResult, b: SearchResult) => number> = {
    relevance: (a, b) => b.match.score - a.match.score || newest(a, b),
    newest,
    oldest: (a, b) => -newest(a, b),
    title: (a, b) => a.doc.title.localeCompare(b.doc.title, "he") || newest(a, b),
  };
  return results.sort(order[f.sort]);
}
