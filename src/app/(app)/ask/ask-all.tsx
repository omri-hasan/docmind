"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChatThread } from "@/components/chat/chat-thread";
import { useCatalog } from "@/components/catalog/catalog-provider";
import { useVault } from "@/components/vault/vault-provider";
import type { DocumentAnalysis } from "@/lib/ai/analysis-types";
import { askAcrossDocuments, readable, type LibraryDoc } from "@/lib/chat/across";
import { ChatError, clearChat, loadChat, type ChatMessage } from "@/lib/chat/client";
import { listDocuments, loadAnalyses, type DocumentItem } from "@/lib/documents/client";

const SUGGESTIONS = [
  "אילו מסמכים מסתיימים או פגים בחודשים הקרובים?",
  "כמה שילמתי בסך הכול לפי הקבלות והחשבוניות?",
  "אילו פוליסות ביטוח יש לי ומה מספרי הפוליסה?",
  "יש לי אחריות בתוקף על מוצרים?",
];

export function AskAll() {
  const { key } = useVault();
  const { categoryName, tagNames } = useCatalog();
  const [items, setItems] = useState<DocumentItem[] | null>(null);
  const [analyses, setAnalyses] = useState<Map<string, DocumentAnalysis> | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState<"selecting" | "answering">();
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    listDocuments(key).then(setItems, () => {
      setItems([]);
      setError("לא הצלחנו לטעון את המסמכים.");
    });
    loadAnalyses(key).then(setAnalyses, () => setAnalyses(new Map()));
    loadChat(key, null).then(setMessages, (err) => {
      setMessages([]);
      setError(err instanceof ChatError ? err.message : "לא הצלחנו לטעון את השיחה.");
    });
  }, [key]);

  const docs = useMemo<LibraryDoc[]>(
    () =>
      (items ?? []).map((item) => ({
        item,
        analysis: analyses?.get(item.id),
        category: categoryName(item.meta?.categoryId) ?? item.meta?.category ?? "",
        tags: tagNames(item.meta?.tagIds),
      })),
    [items, analyses, categoryName, tagNames],
  );
  const titles = useMemo(() => new Map(docs.map((d) => [d.item.id, d.item.meta?.title])), [docs]);

  if (items === null || analyses === null || messages === null) {
    return (
      <p role="status" className="text-muted">
        טוען את המסמכים והשיחה…
      </p>
    );
  }

  const count = readable(docs).length;

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        {count === 0
          ? "עוד אין מסמכים מנותחים לשאול עליהם."
          : `Claude יחפש את התשובה ב-${count} המסמכים המנותחים שלך ויקשר לכל מסמך שממנו הגיעה.`}{" "}
        השאלות והתשובות נשמרות מוצפנות.
      </p>
      {count === 0 ? (
        <Link href="/upload" className="font-semibold text-primary underline underline-offset-2">
          העלאת מסמך ראשון
        </Link>
      ) : (
        <ChatThread
          messages={messages}
          pending={pending}
          pendingText={step === "selecting" ? "מחפש את המסמכים הרלוונטיים…" : "Claude קורא את המסמכים ועונה…"}
          error={error}
          notice={notice}
          suggestions={SUGGESTIONS}
          inputLabel="השאלה שלך"
          placeholder="למשל: מתי נגמר חוזה השכירות?"
          emptyText="עוד לא שאלת שאלות על המסמכים שלך."
          citationLabel={(c) =>
            c.documentId ? (
              <Link href={`/documents/${c.documentId}`} className="font-semibold text-primary underline underline-offset-2">
                {titles.get(c.documentId) ?? c.documentTitle ?? "מסמך"}
              </Link>
            ) : (
              "מסמך"
            )
          }
          onAsk={async (question) => {
            setPending(true);
            setError(undefined);
            setNotice(undefined);
            try {
              const result = await askAcrossDocuments(key, docs, messages, question, setStep);
              setMessages((current) => [...(current ?? []), ...result.messages]);
              if (result.saveError) setNotice(result.saveError);
              return true;
            } catch (err) {
              setError(err instanceof ChatError ? err.message : "לא הצלחנו לקבל תשובה. נסה שוב.");
              return false;
            } finally {
              setPending(false);
              setStep(undefined);
            }
          }}
          onClear={async () => {
            try {
              await clearChat(null);
              setMessages([]);
              setNotice(undefined);
            } catch (err) {
              setError(err instanceof ChatError ? err.message : "מחיקת השיחה נכשלה.");
            }
          }}
        />
      )}
    </>
  );
}
