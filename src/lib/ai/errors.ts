import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** An error with a Hebrew message that is safe to show the user, and an HTTP status. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function isAiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
export function anthropic() {
  client ??= new Anthropic();
  return client;
}

/**
 * Maps a failed Claude API call to an AiError. Logs only the error type and
 * status, never request or response content.
 */
export function toAiError(err: unknown, where: string): AiError {
  if (err instanceof AiError) return err;
  if (err instanceof Anthropic.APIError) {
    console.error(`${where}: Claude API error`, err.status, err.constructor.name);
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      return new AiError("מפתח ה-API של Claude לא תקין. צריך לבדוק את ההגדרות בשרת.", 503);
    }
    if (err instanceof Anthropic.RateLimitError) {
      return new AiError("יותר מדי בקשות כרגע. נסה שוב בעוד דקה.", 429);
    }
    if (err instanceof Anthropic.BadRequestError) {
      return new AiError("הבקשה ל-Claude לא התקבלה. ייתכן שהקובץ פגום או ארוך מדי.", 422);
    }
    return new AiError("שירות ה-AI לא זמין כרגע. נסה שוב בעוד כמה דקות.", 502);
  }
  console.error(`${where}: unexpected error`, err instanceof Error ? err.name : typeof err);
  return new AiError("משהו השתבש. נסה שוב.", 500);
}
