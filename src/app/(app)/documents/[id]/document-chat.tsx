"use client";

import { useEffect, useMemo, useState } from "react";
import { MessagesSquare } from "lucide-react";
import { ChatThread } from "@/components/chat/chat-thread";
import { useVault } from "@/components/vault/vault-provider";
import { formatFieldValue } from "./analysis-panel";
import type { DocumentContext } from "@/lib/ai/chat-types";
import {
  askAboutDocument,
  ChatError,
  clearChat,
  loadChat,
  type ChatMessage,
} from "@/lib/chat/client";
import type { DocumentItem } from "@/lib/documents/client";

const SUGGESTIONS = [
  "מתי המסמך מסתיים או פג תוקף?",
  "אילו סכומים מופיעים במסמך?",
  "מי הצדדים במסמך?",
  "מה הדברים הכי חשובים שכדאי לי לדעת?",
];

export function DocumentChat({ doc }: { doc: DocumentItem }) {
  const { key } = useVault();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    loadChat(key, doc.id).then(setMessages, (err) => {
      setMessages([]);
      setError(err instanceof ChatError ? err.message : "לא הצלחנו לטעון את השיחה.");
    });
  }, [key, doc.id]);

  const context = useMemo<DocumentContext | null>(() => {
    const a = doc.analysis;
    if (!a || (!a.fullText.trim() && a.fields.length === 0)) return null;
    return {
      title: doc.meta?.title ?? a.title ?? "מסמך",
      text: a.fullText,
      summary: a.summary,
      // Dates are sent the way people read them, so answers quote them naturally.
      fields: a.fields.map((f) => ({ label: f.label, value: formatFieldValue(f) })),
    };
  }, [doc.analysis, doc.meta?.title]);

  return (
    <section aria-labelledby="chat-heading" className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 id="chat-heading" className="flex items-center gap-2 text-lg font-bold">
        <MessagesSquare size={20} aria-hidden="true" className="text-primary" />
        שאלות על המסמך
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted">
        Claude עונה רק מתוך המסמך הזה ומצטט את המקום שבו מצא את התשובה. השאלות והתשובות נשמרות
        מוצפנות.
      </p>

      {!context ? (
        <p className="text-muted">
          כדי לשאול שאלות, צריך קודם לנתח את המסמך עם Claude או למלא את הפרטים שלו.
        </p>
      ) : messages === null ? (
        <p role="status" className="text-muted">
          טוען את השיחה…
        </p>
      ) : (
        <ChatThread
          messages={messages}
          pending={pending}
          error={error}
          notice={notice}
          suggestions={SUGGESTIONS}
          inputLabel="השאלה שלך על המסמך"
          placeholder="למשל: מה ההשתתפות העצמית?"
          emptyText="עוד לא שאלת שאלות על המסמך הזה."
          citationLabel={(c) => (c.source === "fields" ? "מהפרטים שאישרת" : "מהמסמך")}
          onAsk={async (question) => {
            setPending(true);
            setError(undefined);
            setNotice(undefined);
            try {
              const result = await askAboutDocument(key, doc.id, context, messages, question);
              setMessages((current) => [...(current ?? []), ...result.messages]);
              if (result.saveError) setNotice(result.saveError);
              return true;
            } catch (err) {
              setError(err instanceof ChatError ? err.message : "לא הצלחנו לקבל תשובה. נסה שוב.");
              return false;
            } finally {
              setPending(false);
            }
          }}
          onClear={async () => {
            try {
              await clearChat(doc.id);
              setMessages([]);
              setNotice(undefined);
            } catch (err) {
              setError(err instanceof ChatError ? err.message : "מחיקת השיחה נכשלה.");
            }
          }}
        />
      )}
    </section>
  );
}
