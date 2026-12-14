import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/ai/errors";

const fail = (status: number, error: string) => Response.json({ error }, { status });

const BLOCKED_MESSAGE = "החשבון שלך הושהה, ולכן אי אפשר להשתמש כרגע בניתוח ובשאלות. המסמכים שלך נשמרים.";

/**
 * Every AI route starts here: verifies the signed-in user (the proxy is not an
 * authorization check), that AI is configured, and the user's usage limit.
 * Returns an error response to send, or null to continue.
 */
export async function guardAiRequest(kind: "analyze" | "chat"): Promise<Response | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return fail(401, "צריך להתחבר מחדש.");
  if (!isAiConfigured()) return fail(503, "שירות ה-AI עוד לא הוגדר בשרת (חסר ANTHROPIC_API_KEY).");

  const { data: allowed, error } = await supabase.rpc("consume_ai_quota", { p_kind: kind });
  if (error) {
    // Before migration 0009 runs, the function does not exist: allow, but say so in the log.
    if (error.code === "PGRST202" || error.code === "42883") {
      console.warn("ai quota: consume_ai_quota missing, run migration 0009");
      return null;
    }
    console.error("ai quota: check failed", error.code);
    return fail(503, "לא הצלחנו לבדוק את מכסת השימוש. נסה שוב בעוד רגע.");
  }
  if (!allowed) {
    const { data: blocked } = await supabase.rpc("is_blocked");
    if (blocked === true) return fail(403, BLOCKED_MESSAGE);
    return fail(
      429,
      kind === "analyze"
        ? "הגעת למכסת הניתוחים לשעה הקרובה (30 בשעה, 150 ביום). נסה שוב מאוחר יותר."
        : "הגעת למכסת השאלות לשעה הקרובה (60 בשעה, 300 ביום). נסה שוב מאוחר יותר.",
    );
  }
  return null;
}
