import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/ai/errors";
import { CHAT_LIMITS, type ChatTurn } from "@/lib/ai/chat-types";

// Validation shared by the chat routes. Every value from the browser is
// treated as untrusted: types checked, lengths capped.

export const fail = (status: number, error: string) => Response.json({ error }, { status });

export const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

export const obj = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

export function parseFields(value: unknown, max: number) {
  return Array.isArray(value)
    ? value
        .slice(0, max)
        .map(obj)
        .map((f) => ({ label: str(f.label, 80).trim(), value: str(f.value, 500).trim() }))
        .filter((f) => f.label && f.value)
    : [];
}

/** Returns the conversation, starting and ending with the user, or null if invalid. */
export function parseHistory(value: unknown): ChatTurn[] | null {
  if (!Array.isArray(value)) return null;
  const history: ChatTurn[] = value
    .slice(-CHAT_LIMITS.historyTurns)
    .map(obj)
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as ChatTurn["role"],
      content: str(m.content, CHAT_LIMITS.messageChars).trim(),
    }))
    .filter((m) => m.content);
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length || history[history.length - 1].role !== "user") return null;
  return history;
}

/** Verifies the signed-in user and that AI is configured. Returns an error response, or null. */
export async function checkChatRequest(): Promise<Response | null> {
  // The proxy is not an authorization check: verify the user here.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return fail(401, "צריך להתחבר מחדש.");
  if (!isAiConfigured()) return fail(503, "שירות ה-AI עוד לא הוגדר בשרת (חסר ANTHROPIC_API_KEY).");
  return null;
}
