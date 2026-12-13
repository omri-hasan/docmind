// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EMPTY_FILTERS,
  matchDocument,
  normalize,
  prepare,
  queryTerms,
  searchLibrary,
  type SearchableDoc,
} from "./search.ts";

function doc(overrides: Partial<SearchableDoc>): SearchableDoc {
  return {
    id: "x",
    title: "",
    tagIds: [],
    tagNames: [],
    summary: "",
    fields: [],
    fullText: "",
    uploadedOn: "2026-01-01",
    documentDates: [],
    status: "ready",
    createdAt: "2026-01-01T10:00:00Z",
    ...overrides,
  };
}

const lease = doc({
  id: "lease",
  title: "חוזה שכירות - רחוב הרצל 12",
  categoryId: "c-contracts",
  categoryName: "חוזים והסכמים",
  tagIds: ["t-home"],
  tagNames: ["דירה"],
  fields: [
    { label: "תאריך סיום החוזה", value: "2027-03-31" },
    { label: "שם המשכיר", value: "יוסי כהן" },
  ],
  summary: "חוזה שכירות לשנה עם אפשרות הארכה.",
  uploadedOn: "2026-02-10",
  documentDates: ["2026-04-01", "2027-03-31"],
  createdAt: "2026-02-10T08:00:00Z",
});

const policy = doc({
  id: "policy",
  title: "פוליסת ביטוח רכב",
  categoryId: "c-insurance",
  categoryName: "ביטוח",
  fields: [{ label: "מספר פוליסה", value: "123-456-789" }],
  fullText: "הפוליסה מכסה נזקי צד ג׳ ונזק עצמי. ההשתתפות העצמית היא 1,500 ₪ לכל מקרה.",
  status: "needs_review",
  uploadedOn: "2026-05-20",
  documentDates: ["2026-06-01", "2027-05-31"],
  createdAt: "2026-05-20T08:00:00Z",
});

const receipt = doc({
  id: "receipt",
  title: "קבלה - מקרר",
  status: "uploaded",
  uploadedOn: "2026-07-01",
  createdAt: "2026-07-01T08:00:00Z",
});

const prepared = [lease, policy, receipt].map(prepare);
const ids = (filters: Partial<typeof EMPTY_FILTERS>) =>
  searchLibrary(prepared, { ...EMPTY_FILTERS, ...filters }).map((r) => r.doc.id);

test("normalize removes niqqud, quote marks and final letters", () => {
  assert.equal(normalize("  תְּעוּדַת  ז\"ה "), "תעודת זה");
  assert.equal(normalize("ביטוחים"), "ביטוחימ");
  assert.deepEqual(queryTerms("  חוזה   דירה "), ["חוזה", "דירה"]);
});

test("Hebrew prefixes and final letters still match", () => {
  assert.deepEqual(ids({ query: "פוליסה" }), ["policy"], "matches הפוליסה in the text and פוליסת in the title");
  assert.deepEqual(ids({ query: "כהן" }), ["lease"], "final ן in the query matches");
  assert.deepEqual(ids({ query: "צד ג" }), ["policy"], "the geresh is ignored");
});

test("every word must match, anywhere in the document", () => {
  assert.deepEqual(ids({ query: "חוזה דירה" }), ["lease"], "title + tag");
  assert.deepEqual(ids({ query: "חוזה רכב" }), []);
});

test("numbers match without dashes or spaces", () => {
  assert.deepEqual(ids({ query: "123456789" }), ["policy"]);
  assert.deepEqual(ids({ query: "456 789" }), ["policy"]);
});

test("a match outside the title is reported with a snippet", () => {
  const match = matchDocument(prepare(policy), queryTerms("השתתפות עצמית"));
  assert.equal(match?.hit?.where, "text");
  assert.match(match!.hit!.snippet, /ההשתתפות העצמית/);
  const titleOnly = matchDocument(prepare(receipt), queryTerms("מקרר"));
  assert.equal(titleOnly?.hit, undefined);
});

test("title matches rank above full-text matches", () => {
  const withText = doc({ id: "other", title: "מכתב", fullText: "בעניין פוליסה ישנה", createdAt: "2026-09-01T00:00:00Z" });
  const results = searchLibrary([withText, policy].map(prepare), { ...EMPTY_FILTERS, query: "פוליסה" });
  assert.deepEqual(results.map((r) => r.doc.id), ["policy", "other"]);
});

test("category, tag and status filters", () => {
  assert.deepEqual(ids({ categoryId: "c-insurance" }), ["policy"]);
  assert.deepEqual(ids({ categoryId: "none" }), ["receipt"]);
  assert.deepEqual(ids({ tagId: "t-home" }), ["lease"]);
  assert.deepEqual(ids({ status: "needs_review" }), ["policy"]);
  assert.deepEqual(ids({ status: "pending" }), ["receipt"]);
});

test("date filters by upload date or by dates inside the document", () => {
  assert.deepEqual(ids({ dateFrom: "2026-05-01", dateTo: "2026-06-30" }), ["policy"]);
  assert.deepEqual(ids({ dateMode: "document", dateFrom: "2027-03-01", dateTo: "2027-03-31" }), ["lease"]);
  assert.deepEqual(ids({ dateMode: "document", dateFrom: "2027-01-01" }), ["policy", "lease"]);
});

test("sorting", () => {
  assert.deepEqual(ids({}), ["receipt", "policy", "lease"], "no query: newest first");
  assert.deepEqual(ids({ sort: "oldest" }), ["lease", "policy", "receipt"]);
  assert.deepEqual(ids({ sort: "title" }), ["lease", "policy", "receipt"]);
});
