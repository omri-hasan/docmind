// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CatalogError,
  createCatalog,
  ensureEntries,
  ensureEntry,
  parseCatalog,
  removeEntry,
  renameEntry,
} from "./catalog.ts";

function counter() {
  let n = 0;
  return () => `id-${++n}`;
}

test("createCatalog seeds the default categories and no tags", () => {
  const catalog = createCatalog(["ביטוח", "  רכב  "], counter());
  assert.deepEqual(catalog.categories, [
    { id: "id-1", name: "ביטוח" },
    { id: "id-2", name: "רכב" },
  ]);
  assert.deepEqual(catalog.tags, []);
});

test("ensureEntry reuses an existing name, ignoring case and spaces", () => {
  const list = [{ id: "a", name: "Harel" }];
  const same = ensureEntry(list, "  harel ", counter());
  assert.equal(same.id, "a");
  assert.equal(same.list, list, "the list is unchanged");

  const added = ensureEntry(list, "מגדל", counter());
  assert.equal(added.id, "id-1");
  assert.equal(added.list.length, 2);
  assert.equal(list.length, 1, "the input list is not modified");
});

test("ensureEntry rejects an empty name", () => {
  assert.throws(() => ensureEntry([], "   "), CatalogError);
});

test("ensureEntries adds several tags once each, in order", () => {
  const { list, ids } = ensureEntries([{ id: "x", name: "2026" }], ["דירה", "2026", "דירה", ""], counter());
  assert.deepEqual(ids, ["id-1", "x"]);
  assert.equal(list.length, 2);
});

test("renameEntry refuses a name another entry already uses", () => {
  const list = [
    { id: "a", name: "ביטוח" },
    { id: "b", name: "רכב" },
  ];
  assert.throws(() => renameEntry(list, "b", "ביטוח"), CatalogError);
  assert.deepEqual(renameEntry(list, "b", "רכבים")[1], { id: "b", name: "רכבים" });
  assert.deepEqual(renameEntry(list, "a", "ביטוח")[0], { id: "a", name: "ביטוח" }, "same name on itself is fine");
});

test("removeEntry and parseCatalog", () => {
  assert.deepEqual(removeEntry([{ id: "a", name: "x" }], "a"), []);
  const parsed = parseCatalog({ categories: [{ id: "a", name: " ביטוח " }, { id: 3 }, null], tags: "bad" });
  assert.deepEqual(parsed, { version: 1, categories: [{ id: "a", name: "ביטוח" }], tags: [] });
});
