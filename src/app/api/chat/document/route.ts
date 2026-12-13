import { createClient } from "@/lib/supabase/server";
import { answerAboutDocument } from "@/lib/ai/chat";
import { AiError, isAiConfigured } from "@/lib/ai/errors";
import { CHAT_LIMITS, type ChatTurn, type DocumentContext } from "@/lib/ai/chat-types";

// POST /api/chat/document  { document: DocumentContext, messages: ChatTurn[] }
// The browser sends the decrypted document text and the conversation for one
// request. Nothing is stored or logged; the answer goes back to the browser,
// which encrypts it before saving.

export const maxDuration = 120;

const fail = (status: number, error: string) => Response.json({ error }, { status });

const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

function parseBody(body: unknown): { doc: DocumentContext; history: ChatTurn[] } | null {
  if (!body || typeof body !== "object") return null;
  const { document, messages } = body as Record<string, unknown>;
  if (!document || typeof document !== "object" || !Array.isArray(messages)) return null;
  const d = document as Record<string, unknown>;

  const fields = Array.isArray(d.fields)
    ? d.fields
        .slice(0, CHAT_LIMITS.fields)
        .map((f) => (f && typeof f === "object" ? (f as Record<string, unknown>) : {}))
        .map((f) => ({ label: str(f.label, 80).trim(), value: str(f.value, 500).trim() }))
        .filter((f) => f.label && f.value)
    : [];
  const doc: DocumentContext = {
    title: str(d.title, 120).trim() || "מסמך",
    text: str(d.text, CHAT_LIMITS.textChars),
    summary: str(d.summary, 1500),
    fields,
  };

  const history: ChatTurn[] = messages
    .slice(-CHAT_LIMITS.historyTurns)
    .map((m) => (m && typeof m === "object" ? (m as Record<string, unknown>) : {}))
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as ChatTurn["role"],
      content: str(m.content, CHAT_LIMITS.messageChars).trim(),
    }))
    .filter((m) => m.content);
  // The conversation must start and end with the user.
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length || history[history.length - 1].role !== "user") return null;
  return { doc, history };
}

export async function POST(request: Request) {
  // The proxy is not an authorization check: verify the user here.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return fail(401, "צריך להתחבר מחדש.");
  if (!isAiConfigured()) return fail(503, "שירות ה-AI עוד לא הוגדר בשרת (חסר ANTHROPIC_API_KEY).");

  const parsed = parseBody(await request.json().catch(() => null));
  if (!parsed) return fail(400, "הבקשה לא תקינה.");

  try {
    const answer = await answerAboutDocument(parsed.doc, parsed.history);
    return Response.json({ answer }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof AiError) return fail(err.status, err.message);
    return fail(500, "משהו השתבש. נסה שוב.");
  }
}
