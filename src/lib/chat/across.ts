import { formatFieldValue } from "@/lib/ai/format";
import {
  ACROSS_LIMITS,
  CHAT_LIMITS,
  type CrossDocument,
  type LibraryEntry,
} from "@/lib/ai/chat-types";
import type { DocumentAnalysis } from "@/lib/ai/analysis-types";
import type { DocumentItem } from "@/lib/documents/client";
import { chatHistory, postChat, recordExchange, type AskResult, type ChatMessage } from "@/lib/chat/client";

// Questions across all documents (milestone 7). Everything here runs in the
// browser: it decides how much decrypted content each request needs.
//   Small library: every document goes straight to the answer step.
//   Larger library: first a short index (no full text) to pick documents,
//   then only the picked documents in full.

export type LibraryDoc = {
  item: DocumentItem;
  analysis: DocumentAnalysis | undefined;
  category: string;
  tags: string[];
};

const day = (iso: string) => iso.slice(0, 10);
const titleOf = (d: LibraryDoc) => d.item.meta?.title ?? d.analysis?.title ?? "מסמך";

export function toEntry(d: LibraryDoc): LibraryEntry {
  return {
    id: d.item.id,
    title: titleOf(d),
    category: d.category,
    tags: d.tags,
    uploaded: day(d.item.createdAt),
    summary: (d.analysis?.summary ?? "").slice(0, 600),
    fields: (d.analysis?.fields ?? []).slice(0, 12).map((f) => ({
      label: f.label,
      value: formatFieldValue(f),
    })),
  };
}

export function toCrossDocument(d: LibraryDoc): CrossDocument {
  return {
    id: d.item.id,
    title: titleOf(d),
    category: d.category,
    uploaded: day(d.item.createdAt),
    summary: d.analysis?.summary ?? "",
    text: (d.analysis?.fullText ?? "").slice(0, CHAT_LIMITS.textChars),
    fields: (d.analysis?.fields ?? []).slice(0, CHAT_LIMITS.fields).map((f) => ({
      label: f.label,
      value: formatFieldValue(f),
    })),
  };
}

/** Documents that have something to read (an analysis with text or fields). */
export const readable = (docs: LibraryDoc[]) =>
  docs.filter((d) => d.analysis && (d.analysis.fullText.trim() || d.analysis.fields.length));

export async function askAcrossDocuments(
  key: CryptoKey,
  docs: LibraryDoc[],
  previous: ChatMessage[],
  question: string,
  onStep?: (step: "selecting" | "answering") => void,
): Promise<AskResult> {
  const messages = chatHistory(previous, question);
  const candidates = readable(docs);
  const totalText = candidates.reduce((n, d) => n + (d.analysis?.fullText.length ?? 0), 0);

  let chosen = candidates;
  if (candidates.length > ACROSS_LIMITS.documents || totalText > ACROSS_LIMITS.directTextChars) {
    onStep?.("selecting");
    const ids = await postChat(
      "/api/chat/all",
      {
        step: "select",
        entries: candidates.slice(0, ACROSS_LIMITS.entries).map(toEntry),
        messages,
      },
      (o) => (Array.isArray(o.ids) ? (o.ids as string[]) : undefined),
    );
    const byId = new Map(candidates.map((d) => [d.item.id, d]));
    chosen = ids.map((id) => byId.get(id)).filter((d): d is LibraryDoc => Boolean(d));
  }

  onStep?.("answering");
  const segments = await postChat("/api/chat/all", {
    step: "answer",
    documents: chosen.slice(0, ACROSS_LIMITS.documents).map(toCrossDocument),
    messages,
  });
  return recordExchange(key, null, question, segments);
}
