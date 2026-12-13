// The user's categories and tags, as plain data. Pure functions only (no
// browser or Supabase imports), so they can be unit-tested with `npm test`.
// The whole catalog is stored encrypted; see ./store.ts.

export type CatalogEntry = { id: string; name: string };

export type Catalog = {
  version: 1;
  categories: CatalogEntry[];
  tags: CatalogEntry[];
};

export type CatalogList = "categories" | "tags";

export const MAX_NAME_LENGTH = 40;

/** An error whose message is safe to show the user (Hebrew). */
export class CatalogError extends Error {}

type NewId = () => string;
const randomId: NewId = () => crypto.randomUUID();

export function cleanName(name: string) {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

const sameName = (a: string, b: string) =>
  cleanName(a).toLocaleLowerCase("he") === cleanName(b).toLocaleLowerCase("he");

export function createCatalog(defaultCategories: readonly string[], newId: NewId = randomId): Catalog {
  return {
    version: 1,
    categories: defaultCategories.map((name) => ({ id: newId(), name: cleanName(name) })),
    tags: [],
  };
}

export function findByName(list: CatalogEntry[], name: string) {
  return list.find((entry) => sameName(entry.name, name));
}

export function findById(list: CatalogEntry[], id: string | undefined) {
  return id ? list.find((entry) => entry.id === id) : undefined;
}

/**
 * Returns the id of the entry with this name, adding it if needed. Matching
 * ignores case and extra spaces. Does not modify the input list.
 */
export function ensureEntry(
  list: CatalogEntry[],
  name: string,
  newId: NewId = randomId,
): { list: CatalogEntry[]; id: string } {
  const clean = cleanName(name);
  if (!clean) throw new CatalogError("השם ריק. כתוב לפחות תו אחד.");
  const existing = findByName(list, clean);
  if (existing) return { list, id: existing.id };
  const entry = { id: newId(), name: clean };
  return { list: [...list, entry], id: entry.id };
}

/** Adds several names at once; returns their ids in the same order, without duplicates. */
export function ensureEntries(
  list: CatalogEntry[],
  names: string[],
  newId: NewId = randomId,
): { list: CatalogEntry[]; ids: string[] } {
  let current = list;
  const ids: string[] = [];
  for (const name of names) {
    if (!cleanName(name)) continue;
    const result = ensureEntry(current, name, newId);
    current = result.list;
    if (!ids.includes(result.id)) ids.push(result.id);
  }
  return { list: current, ids };
}

export function renameEntry(list: CatalogEntry[], id: string, name: string): CatalogEntry[] {
  const clean = cleanName(name);
  if (!clean) throw new CatalogError("השם ריק. כתוב לפחות תו אחד.");
  const clash = list.find((entry) => entry.id !== id && sameName(entry.name, clean));
  if (clash) throw new CatalogError(`כבר קיים פריט בשם "${clash.name}". בחר שם אחר.`);
  return list.map((entry) => (entry.id === id ? { ...entry, name: clean } : entry));
}

export function removeEntry(list: CatalogEntry[], id: string): CatalogEntry[] {
  return list.filter((entry) => entry.id !== id);
}

export function sortedByName(list: CatalogEntry[]): CatalogEntry[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, "he"));
}

/** Accepts data decrypted from storage; drops anything malformed. */
export function parseCatalog(value: unknown): Catalog {
  const entries = (raw: unknown): CatalogEntry[] =>
    Array.isArray(raw)
      ? raw
          .filter(
            (e): e is CatalogEntry =>
              !!e && typeof e === "object" && typeof e.id === "string" && typeof e.name === "string",
          )
          .map((e) => ({ id: e.id, name: cleanName(e.name) }))
          .filter((e) => e.name)
      : [];
  const obj = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return { version: 1, categories: entries(obj.categories), tags: entries(obj.tags) };
}
