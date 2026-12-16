"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Accessibility, X } from "lucide-react";

// The accessibility menu Israeli users expect on every site: larger text, high
// contrast, underlined links, a plain font and no motion. The choices are kept
// in this browser (localStorage) and applied as classes on <html>; the script
// in the root layout applies them before the first paint, so pages don't flash.

import { A11Y_KEY } from "@/lib/a11y";

type Prefs = { size: 0 | 1 | 2; contrast: boolean; links: boolean; font: boolean; motion: boolean };
const DEFAULTS: Prefs = { size: 0, contrast: false, links: false, font: false, motion: false };

const TOGGLES: { key: Exclude<keyof Prefs, "size">; label: string }[] = [
  { key: "contrast", label: "ניגודיות גבוהה" },
  { key: "links", label: "הדגשת קישורים" },
  { key: "font", label: "גופן קריא" },
  { key: "motion", label: "עצירת אנימציות" },
];
const SIZES = ["רגיל", "גדול", "גדול מאוד"] as const;

/** Applies the preferences to <html>. Kept in sync with the inline script in layout.tsx. */
function apply(p: Prefs) {
  const c = document.documentElement.classList;
  c.remove("a11y-size-1", "a11y-size-2");
  if (p.size) c.add(`a11y-size-${p.size}`);
  c.toggle("a11y-contrast", p.contrast);
  c.toggle("a11y-links", p.links);
  c.toggle("a11y-font", p.font);
  c.toggle("a11y-motion", p.motion);
}

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(A11Y_KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function AccessibilityMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [status, setStatus] = useState("");

  useEffect(() => {
    // Read once in the browser; the server renders the defaults.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(load());
  }, []);

  function update(next: Prefs, message: string) {
    setPrefs(next);
    apply(next);
    setStatus(message);
    try {
      localStorage.setItem(A11Y_KEY, JSON.stringify(next));
    } catch {
      // Private mode: the choice still applies until the page is closed.
    }
  }

  const changed = JSON.stringify(prefs) !== JSON.stringify(DEFAULTS);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatus("");
          dialog.current?.showModal();
        }}
        aria-haspopup="dialog"
        aria-label="תפריט נגישות"
        title="תפריט נגישות"
        className="fixed start-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg md:bottom-4"
      >
        <Accessibility size={26} aria-hidden="true" />
      </button>

      {/* A native modal dialog: focus moves in, Esc closes it, focus returns to the button. */}
      <dialog
        ref={dialog}
        aria-labelledby="a11y-title"
        className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-stone-500 bg-card p-5 text-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="a11y-title" className="text-lg font-bold">
            תפריט נגישות
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="סגירת תפריט הנגישות"
            className="flex size-11 items-center justify-center rounded-lg hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-semibold">גודל טקסט</legend>
          <div className="grid grid-cols-3 gap-2">
            {SIZES.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={prefs.size === i}
                onClick={() => update({ ...prefs, size: i as Prefs["size"] }, `גודל טקסט: ${label}`)}
                className={`min-h-11 rounded-xl border px-2 text-sm font-medium ${
                  prefs.size === i ? "border-primary bg-primary text-primary-foreground" : "border-stone-500 bg-card"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-2">
          {TOGGLES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={prefs[key]}
              onClick={() => update({ ...prefs, [key]: !prefs[key] }, `${label}: ${prefs[key] ? "כבוי" : "פעיל"}`)}
              className={`flex min-h-11 items-center justify-between rounded-xl border px-4 text-start font-medium ${
                prefs[key] ? "border-primary bg-accent" : "border-stone-500 bg-card"
              }`}
            >
              {label}
              <span className="text-sm">{prefs[key] ? "פעיל" : "כבוי"}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!changed}
            onClick={() => update(DEFAULTS, "ההגדרות אופסו.")}
            className="min-h-11 rounded-xl border border-stone-500 px-4 font-medium disabled:opacity-50"
          >
            איפוס
          </button>
          <Link
            href="/accessibility"
            onClick={() => dialog.current?.close()}
            className="min-h-11 content-center px-2 text-sm underline underline-offset-2"
          >
            הצהרת נגישות
          </Link>
        </div>

        <p role="status" className="mt-3 min-h-5 text-sm text-muted">
          {status}
        </p>
      </dialog>
    </>
  );
}
