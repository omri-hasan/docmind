"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useCatalog } from "@/components/catalog/catalog-provider";
import {
  CatalogError,
  ensureEntry,
  findByName,
  removeEntry,
  renameEntry,
  sortedByName,
  type CatalogEntry,
  type CatalogList,
} from "@/lib/catalog/catalog";

const inputClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-stone-500 bg-white px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
const buttonClass =
  "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-stone-500 bg-card px-3 text-sm font-medium hover:bg-stone-50 disabled:opacity-60";

const TEXT = {
  categories: {
    heading: "קטגוריות",
    one: "קטגוריה",
    newLabel: "קטגוריה חדשה",
    empty: "אין קטגוריות.",
    deleteNote: "מסמכים בקטגוריה הזו יישארו, בלי קטגוריה.",
  },
  tags: {
    heading: "תגיות",
    one: "תגית",
    newLabel: "תגית חדשה",
    empty: "אין תגיות עדיין. תגיות נוספות גם מתוך מסך הסקירה של כל מסמך.",
    deleteNote: "התגית תוסר מכל המסמכים.",
  },
} as const;

export function CatalogManager() {
  const { catalog, error } = useCatalog();
  if (error) return <div className="mt-6"><FormMessage error={error} /></div>;
  if (!catalog) {
    return (
      <p role="status" className="mt-6 text-muted">
        טוען…
      </p>
    );
  }
  return (
    <div className="mt-6 space-y-6">
      <ListSection list="categories" />
      <ListSection list="tags" />
    </div>
  );
}

function ListSection({ list }: { list: CatalogList }) {
  const { catalog, save } = useCatalog();
  const text = TEXT[list];
  const id = useId();
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState("");
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    document.getElementById(target)?.focus();
  });

  if (!catalog) return null;
  const entries = sortedByName(catalog[list]);

  async function apply(next: CatalogEntry[], message: string) {
    if (!catalog) return;
    setBusy(true);
    setError(undefined);
    try {
      await save({ ...catalog, [list]: next });
      setStatus(message);
      return true;
    } catch (err) {
      setError(err instanceof CatalogError ? err.message : "השמירה נכשלה. נסה שוב.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!catalog) return;
    try {
      if (findByName(catalog[list], draft)) {
        setError(`כבר יש ${text.one} בשם הזה.`);
        return;
      }
      const { list: next } = ensureEntry(catalog[list], draft);
      if (await apply(next, `${text.one} "${draft.trim()}" נוספה.`)) setDraft("");
    } catch (err) {
      setError(err instanceof CatalogError ? err.message : "השמירה נכשלה. נסה שוב.");
    }
  }

  async function rename(entry: CatalogEntry) {
    if (!catalog) return;
    try {
      const next = renameEntry(catalog[list], entry.id, editName);
      if (await apply(next, `השם שונה ל"${editName.trim()}".`)) {
        setEditingId(null);
        pendingFocus.current = `${id}-edit-${entry.id}`;
      }
    } catch (err) {
      setError(err instanceof CatalogError ? err.message : "השמירה נכשלה. נסה שוב.");
    }
  }

  async function remove(entry: CatalogEntry) {
    if (!catalog) return;
    if (await apply(removeEntry(catalog[list], entry.id), `"${entry.name}" נמחקה.`)) {
      setDeletingId(null);
      pendingFocus.current = `${id}-new`;
    }
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-2xl border border-border bg-card p-5">
      <h2 id={`${id}-heading`} className="text-lg font-bold">
        {text.heading} <span className="text-sm font-normal text-muted">({entries.length})</span>
      </h2>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      <form onSubmit={add} className="mt-4 flex gap-2">
        <label htmlFor={`${id}-new`} className="sr-only">
          {text.newLabel}
        </label>
        <input
          id={`${id}-new`}
          value={draft}
          maxLength={40}
          placeholder={text.newLabel}
          onChange={(e) => setDraft(e.target.value)}
          className={inputClass}
        />
        <button type="submit" disabled={busy || !draft.trim()} className={buttonClass}>
          <Plus size={16} aria-hidden="true" />
          הוספה
        </button>
      </form>

      {error && (
        <div className="mt-3">
          <FormMessage error={error} />
        </div>
      )}

      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{text.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {entries.map((entry) => (
            <li key={entry.id} className="py-2">
              {editingId === entry.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void rename(entry);
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <label htmlFor={`${id}-rename-${entry.id}`} className="sr-only">
                    שם חדש עבור {entry.name}
                  </label>
                  <input
                    id={`${id}-rename-${entry.id}`}
                    value={editName}
                    maxLength={40}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setEditingId(null);
                        pendingFocus.current = `${id}-edit-${entry.id}`;
                      }
                    }}
                    className={`${inputClass} flex-1`}
                  />
                  <button type="submit" disabled={busy} className={buttonClass}>
                    שמירה
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      pendingFocus.current = `${id}-edit-${entry.id}`;
                    }}
                    className={buttonClass}
                  >
                    ביטול
                  </button>
                </form>
              ) : deletingId === entry.id ? (
                <div
                  role="group"
                  aria-label={`אישור מחיקה של ${entry.name}`}
                  className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 px-3 py-2"
                >
                  <span className="text-sm text-red-800">
                    למחוק את &quot;{entry.name}&quot;? {text.deleteNote}
                  </span>
                  <button
                    id={`${id}-confirm-${entry.id}`}
                    type="button"
                    onClick={() => void remove(entry)}
                    disabled={busy}
                    className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    כן, למחוק
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeletingId(null);
                      pendingFocus.current = `${id}-delete-${entry.id}`;
                    }}
                    className="min-h-11 rounded-lg px-4 text-sm font-medium hover:bg-red-100"
                  >
                    ביטול
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 break-words">{entry.name}</span>
                  <button
                    id={`${id}-edit-${entry.id}`}
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditName(entry.name);
                      setDeletingId(null);
                      pendingFocus.current = `${id}-rename-${entry.id}`;
                    }}
                    aria-label={`שינוי השם של ${entry.name}`}
                    className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-stone-100"
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                  <button
                    id={`${id}-delete-${entry.id}`}
                    type="button"
                    onClick={() => {
                      setDeletingId(entry.id);
                      setEditingId(null);
                      pendingFocus.current = `${id}-confirm-${entry.id}`;
                    }}
                    aria-label={`מחיקת ${entry.name}`}
                    className="inline-flex size-11 items-center justify-center rounded-lg text-red-800 hover:bg-red-50"
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
