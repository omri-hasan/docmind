import { answerAboutDocument } from "@/lib/ai/chat";
import { AiError } from "@/lib/ai/errors";
import { CHAT_LIMITS, type DocumentContext } from "@/lib/ai/chat-types";
import { checkChatRequest, fail, obj, parseFields, parseHistory, str } from "@/lib/ai/chat-request";

// POST /api/chat/document  { document: DocumentContext, messages: ChatTurn[] }
// The browser sends the decrypted document text and the conversation for one
// request. Nothing is stored or logged; the answer goes back to the browser,
// which encrypts it before saving.

export const maxDuration = 120;

export async function POST(request: Request) {
  const denied = await checkChatRequest();
  if (denied) return denied;

  const body = obj(await request.json().catch(() => null));
  const d = obj(body.document);
  const history = parseHistory(body.messages);
  if (!history || !body.document) return fail(400, "הבקשה לא תקינה.");

  const doc: DocumentContext = {
    title: str(d.title, 120).trim() || "מסמך",
    text: str(d.text, CHAT_LIMITS.textChars),
    summary: str(d.summary, 1500),
    fields: parseFields(d.fields, CHAT_LIMITS.fields),
  };

  try {
    const answer = await answerAboutDocument(doc, history);
    return Response.json({ answer }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof AiError) return fail(err.status, err.message);
    return fail(500, "משהו השתבש. נסה שוב.");
  }
}
