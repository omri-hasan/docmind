"use client";

import { useId, useState } from "react";
import { Plus, X } from "lucide-react";
import { cleanName } from "@/lib/catalog/catalog";

// Free-form tags: type a tag and press Enter or "הוספה"; existing tags are
// offered as suggestions. Each chip has its own labelled remove button.
export function TagEditor({
  tags,
  onChange,
  suggestions,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions: string[];
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const has = (name: string) =>
    tags.some((t) => t.toLocaleLowerCase("he") === name.toLocaleLowerCase("he"));

  function add() {
    const name = cleanName(draft);
    if (!name) return;
    if (has(name)) {
      setAnnouncement(`התגית ${name} כבר קיימת.`);
    } else {
      onChange([...tags, name]);
      setAnnouncement(`התגית ${name} נוספה.`);
    }
    setDraft("");
  }

  function remove(name: string) {
    onChange(tags.filter((t) => t !== name));
    setAnnouncement(`התגית ${name} הוסרה.`);
    document.getElementById(`${id}-input`)?.focus();
  }

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">
        תגיות <span className="font-normal text-muted">(לא חובה)</span>
      </legend>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {tags.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label="התגיות של המסמך">
          {tags.map((tag) => (
            <li
              key={tag}
              className="inline-flex min-h-11 items-center rounded-full border border-slate-500 bg-white ps-3"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => remove(tag)}
                aria-label={`הסרת התגית ${tag}`}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-slate-100"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-sm text-muted">אין תגיות עדיין.</p>
      )}

      <div className="flex gap-2">
        <label htmlFor={`${id}-input`} className="sr-only">
          תגית חדשה
        </label>
        <input
          id={`${id}-input`}
          value={draft}
          list={`${id}-list`}
          maxLength={40}
          placeholder="תגית חדשה, למשל: דירה בתל אביב"
          aria-describedby={`${id}-hint`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          className="min-h-11 w-full min-w-0 rounded-xl border border-slate-500 bg-white px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="button"
          onClick={add}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-slate-500 bg-card px-3 font-medium hover:bg-slate-50"
        >
          <Plus size={16} aria-hidden="true" />
          הוספה
        </button>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
        כתוב תגית ולחץ Enter או &quot;הוספה&quot;. תגיות שכבר השתמשת בהן מוצעות תוך כדי הקלדה.
      </p>
      <datalist id={`${id}-list`}>
        {suggestions
          .filter((s) => !has(s))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </fieldset>
  );
}
