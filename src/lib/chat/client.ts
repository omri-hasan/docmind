import { createClient } from "@/lib/supabase/client";
import { decryptText, encryptText } from "@/lib/vault/crypto";
import {
  answerText,
  CHAT_LIMITS,
  type AnswerSegment,
  type ChatTurn,
  type DocumentContext,
} from "@/lib/ai/chat-types";

// Chat history, encrypted message by message with the vault key.
// documentId = a chat about one document; null = questions across all documents.

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** Assistant answers only: the text split into cited segments. */
  segments?: AnswerSegment[];
  createdAt: string;
};

/** An error whose message is safe to show the user (Hebrew). */
export class ChatError extends Error {}

const context = (documentId: string | null, id: string) => `chat:${documentId ?? "all"}:${id}`;

const isMissingTable = (code?: string) => code === "PGRST205" || code === "42P01";

export async function loadChat(key: CryptoKey, documentId: string | null): Promise<ChatMessage[]> {
  let q = createClient().from("chat_messages").select("id,content_enc,created_at");
  q = documentId ? q.eq("document_id", documentId) : q.is("document_id", null);
  const { data, error } = await q
    .order("created_at", { ascending: true })
    .returns<{ id: string; content_enc: string; created_at: string }[]>();
  if (error) {
    throw new ChatError(
      isMissingTable(error.code)
        ? "טבלת השיחות עוד לא נוצרה ב-Supabase (צריך להריץ את 0007_chat_messages.sql)."
        : "לא הצלחנו לטעון את השיחה. נסה שוב.",
    );
  }
  const messages = await Promise.all(
    data.map(async (row) => {
      try {
        const body = JSON.parse(await decryptText(key, row.content_enc, context(documentId, row.id)));
        return { ...body, id: row.id, createdAt: row.created_at } as ChatMessage;
      } catch {
        return null;
      }
    }),
  );
  return messages.filter((m): m is ChatMessage => m !== null);
}

async function saveMessages(key: CryptoKey, documentId: string | null, messages: ChatMessage[]) {
  const rows = await Promise.all(
    messages.map(async (m) => ({
      id: m.id,
      document_id: documentId,
      created_at: m.createdAt,
      content_enc: await encryptText(
        key,
        JSON.stringify({ role: m.role, text: m.text, segments: m.segments }),
        context(documentId, m.id),
      ),
    })),
  );
  const { error } = await createClient().from("chat_messages").insert(rows);
  if (error) {
    throw new ChatError(
      isMissingTable(error.code)
        ? "טבלת השיחות עוד לא נוצרה ב-Supabase (צריך להריץ את 0007_chat_messages.sql)."
        : "התשובה התקבלה אבל לא נשמרה בהיסטוריה.",
    );
  }
}

export async function clearChat(documentId: string | null) {
  let q = createClient().from("chat_messages").delete();
  q = documentId ? q.eq("document_id", documentId) : q.is("document_id", null);
  const { error } = await q;
  if (error) throw new ChatError("מחיקת השיחה נכשלה. נסה שוב.");
}

function toHistory(messages: ChatMessage[], question: string): ChatTurn[] {
  return [
    ...messages.map((m) => ({
      role: m.role,
      content: (m.segments ? answerText(m.segments) : m.text).slice(0, CHAT_LIMITS.messageChars),
    })),
    { role: "user" as const, content: question },
  ].slice(-CHAT_LIMITS.historyTurns);
}

const pickAnswer = (o: Record<string, unknown>) =>
  Array.isArray(o.answer) ? (o.answer as AnswerSegment[]) : undefined;

/** POSTs JSON and returns the picked part of the reply, or throws a ChatError in Hebrew. */
export async function postChat<T = AnswerSegment[]>(
  url: string,
  body: unknown,
  pick: (o: Record<string, unknown>) => T | undefined = pickAnswer as never,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ChatError("אין חיבור לשרת. בדוק את האינטרנט ונסה שוב.");
  }
  const data: unknown = await response.json().catch(() => null);
  const obj = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const picked = response.ok ? pick(obj) : undefined;
  if (picked === undefined) {
    throw new ChatError(typeof obj.error === "string" ? obj.error : "לא הצלחנו לקבל תשובה. נסה שוב.");
  }
  return picked;
}

export type AskResult = {
  messages: [ChatMessage, ChatMessage];
  /** Set when the answer arrived but could not be saved to the history. */
  saveError?: string;
};

/** Builds the question/answer pair and saves it encrypted; the answer survives a failed save. */
export async function recordExchange(
  key: CryptoKey,
  threadId: string | null,
  question: string,
  segments: AnswerSegment[],
): Promise<AskResult> {
  const now = Date.now();
  const user: ChatMessage = {
    id: crypto.randomUUID(),
    role: "user",
    text: question,
    createdAt: new Date(now).toISOString(),
  };
  const assistant: ChatMessage = {
    id: crypto.randomUUID(),
    role: "assistant",
    text: answerText(segments),
    segments,
    createdAt: new Date(now + 1).toISOString(),
  };
  try {
    await saveMessages(key, threadId, [user, assistant]);
    return { messages: [user, assistant] };
  } catch (err) {
    return {
      messages: [user, assistant],
      saveError: err instanceof ChatError ? err.message : "התשובה לא נשמרה בהיסטוריה.",
    };
  }
}

/** Asks a question about one document and records the exchange. */
export async function askAboutDocument(
  key: CryptoKey,
  documentId: string,
  doc: DocumentContext,
  previous: ChatMessage[],
  question: string,
): Promise<AskResult> {
  const segments = await postChat("/api/chat/document", {
    document: doc,
    messages: toHistory(previous, question),
  });
  return recordExchange(key, documentId, question, segments);
}

export { toHistory as chatHistory };
