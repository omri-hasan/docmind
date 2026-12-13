"use client";

import { Fragment, useId, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import type { Citation } from "@/lib/ai/chat-types";
import type { ChatMessage } from "@/lib/chat/client";

const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 bg-card px-4 font-medium hover:bg-slate-50 disabled:opacity-60";

/** Numbers each distinct quote once per answer, in order of appearance. */
function numberCitations(message: ChatMessage) {
  const sources: Citation[] = [];
  const indexOf = (c: Citation) => {
    const at = sources.findIndex(
      (s) => s.quote === c.quote && s.documentId === c.documentId && s.source === c.source,
    );
    if (at >= 0) return at + 1;
    sources.push(c);
    return sources.length;
  };
  const parts = (message.segments ?? [{ text: message.text, citations: [] }]).map((segment) => ({
    text: segment.text,
    refs: [...new Set(segment.citations.map(indexOf))],
  }));
  return { parts, sources };
}

export function ChatThread({
  messages,
  pending,
  pendingText = "Claude מחפש את התשובה…",
  error,
  notice,
  suggestions,
  inputLabel,
  placeholder,
  emptyText,
  disabled,
  citationLabel,
  onAsk,
  onClear,
}: {
  messages: ChatMessage[];
  pending: boolean;
  /** What to show while waiting for the answer. */
  pendingText?: string;
  error?: string;
  /** A non-blocking note, e.g. "the answer was not saved". */
  notice?: string;
  suggestions: string[];
  inputLabel: string;
  placeholder: string;
  emptyText: string;
  disabled?: boolean;
  /** How to introduce a quoted source, e.g. "מהמסמך" or a link to the document. */
  citationLabel: (citation: Citation) => React.ReactNode;
  /** Resolves when the answer has arrived; rejects to keep the question in the box. */
  onAsk: (question: string) => Promise<boolean>;
  onClear: () => Promise<void>;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || pending || disabled) return;
    setDraft("");
    const ok = await onAsk(q);
    if (!ok) setDraft(q); // keep the question so it can be sent again
    input.current?.focus();
  }

  return (
    <div>
      <div role="log" aria-live="polite" aria-label="השיחה">
        {messages.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <MessageSquare size={16} aria-hidden="true" />
            {emptyText}
          </p>
        ) : (
          <ol className="space-y-3">
            {messages.map((m) => {
              if (m.role === "user") {
                return (
                  <li key={m.id} className="ms-auto max-w-[85%] rounded-2xl bg-indigo-50 px-4 py-2">
                    <span className="sr-only">שאלת: </span>
                    <span className="whitespace-pre-wrap">{m.text}</span>
                  </li>
                );
              }
              const { parts, sources } = numberCitations(m);
              return (
                <li key={m.id} className="max-w-[95%] rounded-2xl border border-border bg-white px-4 py-3">
                  <span className="sr-only">תשובה: </span>
                  <p className="leading-relaxed whitespace-pre-wrap">
                    {parts.map((part, i) => (
                      <Fragment key={i}>
                        {part.text}
                        {part.refs.map((n) => (
                          <sup key={n} className="ms-0.5">
                            <a
                              href={`#${id}-${m.id}-src-${n}`}
                              aria-label={`מקור ${n}`}
                              className="font-semibold text-primary underline underline-offset-2"
                            >
                              [{n}]
                            </a>
                          </sup>
                        ))}
                      </Fragment>
                    ))}
                  </p>
                  {sources.length > 0 && (
                    <div className="mt-3 border-t border-border pt-2">
                      <p className="text-xs font-semibold text-muted">מקורות</p>
                      <ol className="mt-1 space-y-1 text-sm">
                        {sources.map((c, i) => (
                          <li key={i} id={`${id}-${m.id}-src-${i + 1}`} className="flex gap-1.5">
                            <span className="font-semibold">[{i + 1}]</span>
                            <span>
                              {citationLabel(c)}:{" "}
                              <q className="text-slate-700">
                                <bdi>{c.quote}</bdi>
                              </q>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {pending && (
          <p className="mt-3 flex items-center gap-2 text-muted">
            <Loader2 size={18} aria-hidden="true" className="animate-spin" />
            {pendingText}
          </p>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <FormMessage error={error} />
        {notice && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
      </div>

      {messages.length === 0 && suggestions.length > 0 && !disabled && (
        <div className="mt-4">
          <p className="text-sm text-muted">אפשר להתחיל משאלה מוכנה:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => void ask(s)}
                  disabled={pending}
                  className="min-h-11 rounded-full border border-slate-500 px-4 text-sm hover:bg-slate-50 disabled:opacity-60"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
        className="mt-4"
      >
        <label htmlFor={`${id}-q`} className="mb-1 block text-sm font-medium">
          {inputLabel}
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id={`${id}-q`}
            ref={input}
            value={draft}
            rows={2}
            maxLength={2000}
            disabled={disabled}
            placeholder={placeholder}
            aria-describedby={`${id}-hint`}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(draft);
              }
            }}
            className="min-h-11 w-full resize-y rounded-xl border border-slate-500 bg-white px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={pending || disabled || !draft.trim()}
            aria-busy={pending}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            <Send size={18} aria-hidden="true" className="-scale-x-100" />
            שליחה
          </button>
        </div>
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          Enter לשליחה, Shift+Enter לשורה חדשה. Claude יכול לטעות, לכן כל תשובה מגיעה עם המקור שלה.
        </p>
      </form>

      {messages.length > 0 && (
        <div className="mt-4">
          {!confirmClear ? (
            <button type="button" onClick={() => setConfirmClear(true)} className={`${buttonClass} text-sm`}>
              <Trash2 size={16} aria-hidden="true" />
              מחיקת השיחה
            </button>
          ) : (
            <div
              role="group"
              aria-label="אישור מחיקת השיחה"
              className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 px-3 py-2"
            >
              <span className="text-sm text-red-800">למחוק את כל השיחה? אי אפשר לבטל.</span>
              <button
                type="button"
                autoFocus
                onClick={async () => {
                  await onClear();
                  setConfirmClear(false);
                  input.current?.focus();
                }}
                className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white"
              >
                כן, למחוק
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-11 rounded-lg px-4 text-sm font-medium hover:bg-red-100"
              >
                ביטול
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
