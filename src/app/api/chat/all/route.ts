import { answerAcrossDocuments, selectDocuments } from "@/lib/ai/chat-all";
import { AiError } from "@/lib/ai/errors";
import {
  ACROSS_LIMITS,
  CHAT_LIMITS,
  type CrossDocument,
  type LibraryEntry,
} from "@/lib/ai/chat-types";
import { checkChatRequest, fail, obj, parseFields, parseHistory, str } from "@/lib/ai/chat-request";

// POST /api/chat/all
//   { step: "select", entries: LibraryEntry[], messages }   -> { ids: string[] }
//   { step: "answer", documents: CrossDocument[], messages } -> { answer: AnswerSegment[] }
// The browser decrypts only what each step needs. Nothing is stored or logged.

export const maxDuration = 180;

const ID = /^[0-9a-f-]{36}$/i;

function parseEntries(value: unknown): LibraryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, ACROSS_LIMITS.entries)
    .map(obj)
    .map((e) => ({
      id: str(e.id, 36),
      title: str(e.title, 120).trim() || "מסמך",
      category: str(e.category, 40),
      tags: Array.isArray(e.tags) ? e.tags.slice(0, 10).map((t) => str(t, 40)).filter(Boolean) : [],
      uploaded: str(e.uploaded, 10),
      summary: str(e.summary, 600),
      fields: parseFields(e.fields, 12),
    }))
    .filter((e) => ID.test(e.id));
}

function parseDocuments(value: unknown): CrossDocument[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, ACROSS_LIMITS.documents)
    .map(obj)
    .map((d) => ({
      id: str(d.id, 36),
      title: str(d.title, 120).trim() || "מסמך",
      category: str(d.category, 40),
      uploaded: str(d.uploaded, 10),
      summary: str(d.summary, 1500),
      text: str(d.text, CHAT_LIMITS.textChars),
      fields: parseFields(d.fields, CHAT_LIMITS.fields),
    }))
    .filter((d) => ID.test(d.id));
}

export async function POST(request: Request) {
  const denied = await checkChatRequest();
  if (denied) return denied;

  const body = obj(await request.json().catch(() => null));
  const history = parseHistory(body.messages);
  if (!history) return fail(400, "הבקשה לא תקינה.");

  try {
    if (body.step === "select") {
      const entries = parseEntries(body.entries);
      const ids = entries.length ? await selectDocuments(entries, history) : [];
      return Response.json({ ids }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.step === "answer") {
      const answer = await answerAcrossDocuments(parseDocuments(body.documents), history);
      return Response.json({ answer }, { headers: { "Cache-Control": "no-store" } });
    }
    return fail(400, "הבקשה לא תקינה.");
  } catch (err) {
    if (err instanceof AiError) return fail(err.status, err.message);
    return fail(500, "משהו השתבש. נסה שוב.");
  }
}
