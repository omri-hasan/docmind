import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DocumentAnalysis, ExtractedField } from "@/lib/ai/analysis-types";

// Sends one document to Claude and returns a structured analysis.
// Privacy: nothing here logs or stores the document or the result. The caller
// returns the result to the browser, which encrypts it before saving.

const MODEL = "claude-opus-5-5";

const analysisSchema = z.object({
  title: z.string(),
  category: z.string(),
  summary: z.string(),
  fields: z.array(
    z.object({
      label: z.string(),
      value: z.string(),
      kind: z.enum(["date", "amount", "number", "party", "identifier", "text"]),
      date_role: z
        .enum(["expiry", "renewal", "warranty_end", "payment_due", "start", "issue", "other"])
        .nullable(),
      confidence: z.number(),
    }),
  ),
  tags: z.array(z.string()),
  full_text: z.string(),
});

const SYSTEM_PROMPT = `You read personal documents for DocMind, a Hebrew document organizer used in Israel.
The user uploaded one document (a PDF or a photo; it may be scanned, photographed at an angle, or handwritten).
Return a structured analysis. All human-readable text you return must be in Hebrew, except values that are
naturally in another language (names, codes, English terms as they appear in the document).

- title: a short, specific Hebrew title a person would recognise in a list, e.g. "חוזה שכירות - רחוב הרצל 12"
  or "פוליסת ביטוח רכב - הראל 2026". At most 60 characters.
- category: choose exactly one name from the category list in the user message. Only if none fits at all,
  propose a new short Hebrew category name (one or two words).
- summary: 2-3 plain Hebrew sentences: what the document is, between whom, and what matters most
  (amounts, obligations, deadlines).
- fields: the key facts someone would look this document up for. Typically 3-15 fields, depending on the document.
  - label: a short Hebrew label, e.g. "מספר פוליסה", "סכום לתשלום", "תאריך סיום החוזה", "שם המשכיר".
  - value: for kind "date" use YYYY-MM-DD only. For "amount" include the currency as written, e.g. "1,250 ₪".
    Otherwise the value as written in the document.
  - kind: date, amount, number, party (a person or organization), identifier (policy, contract, invoice,
    ID or account number), or text.
  - date_role: for dates only, otherwise null. Use expiry, renewal, warranty_end or payment_due whenever the date
    is a deadline the owner may want a reminder for; start or issue for start and issue dates; other otherwise.
  - confidence: 0 to 1, how sure you are the value is read and interpreted correctly. Use lower values for
    blurry, partly hidden, handwritten or ambiguous text, and for dates whose day/month order is unclear.
  Do not invent facts that are not in the document. Israeli dates are usually written day/month/year.
- tags: 0-5 short Hebrew tags that help find the document later (company, product, property, person, year).
- full_text: a faithful transcription of the document's text in reading order, without commentary.
  If the document is very long, transcribe the first 20,000 characters.
If the file is not a document at all, say so in the summary and return an empty fields list.`;

export class AnalyzeError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let client: Anthropic | null = null;

export function isAiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function analyzeDocument(input: {
  data: Uint8Array;
  mediaType: "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
  categories: string[];
}): Promise<DocumentAnalysis> {
  client ??= new Anthropic();
  const base64 = Buffer.from(input.data).toString("base64");

  const fileBlock: Anthropic.Beta.BetaContentBlockParam =
    input.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: base64 } }
      : { type: "image", source: { type: "base64", media_type: input.mediaType, data: base64 } };

  let message;
  try {
    message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        // Refusals on ordinary personal documents are unlikely; if one happens,
        // the API retries on a fallback model inside the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium", format: betaZodOutputFormat(analysisSchema) },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              fileBlock,
              {
                type: "text",
                text: `Category list:\n${input.categories.map((c) => `- ${c}`).join("\n")}\n\nAnalyze this document.`,
              },
            ],
          },
        ],
      })
      .finalMessage();
  } catch (err) {
    // Log only the error type and status, never request or response content.
    if (err instanceof Anthropic.APIError) {
      console.error("analyze: Claude API error", err.status, err.constructor.name);
      if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
        throw new AnalyzeError("מפתח ה-API של Claude לא תקין. צריך לבדוק את ההגדרות בשרת.", 503);
      }
      if (err instanceof Anthropic.RateLimitError) {
        throw new AnalyzeError("יותר מדי בקשות כרגע. נסה שוב בעוד דקה.", 429);
      }
      if (err instanceof Anthropic.BadRequestError) {
        throw new AnalyzeError(
          "Claude לא הצליח לקרוא את הקובץ. ייתכן שהוא פגום, מוגן בסיסמה או ארוך מדי.",
          422,
        );
      }
      throw new AnalyzeError("שירות ה-AI לא זמין כרגע. נסה שוב בעוד כמה דקות.", 502);
    }
    console.error("analyze: unexpected error", err instanceof Error ? err.name : typeof err);
    throw new AnalyzeError("הניתוח נכשל. נסה שוב.", 500);
  }

  if (message.stop_reason === "refusal") {
    throw new AnalyzeError("לא ניתן לנתח את המסמך הזה באופן אוטומטי.", 422);
  }
  if (message.stop_reason === "max_tokens") {
    throw new AnalyzeError("המסמך ארוך מדי לניתוח אוטומטי.", 422);
  }
  const parsed = message.parsed_output;
  if (!parsed) throw new AnalyzeError("התשובה מ-Claude לא הייתה תקינה. נסה שוב.", 502);

  return normalize(parsed);
}

const clean = (text: string, max: number) => text.replace(/\s+/g, " ").trim().slice(0, max);

function normalize(raw: z.infer<typeof analysisSchema>): DocumentAnalysis {
  const fields: ExtractedField[] = raw.fields
    .map((f) => {
      const kind = f.kind;
      let value = clean(f.value, 500);
      let confidence = Number.isFinite(f.confidence) ? Math.min(1, Math.max(0, f.confidence)) : 0.5;
      if (kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) confidence = Math.min(confidence, 0.4);
      if (kind === "date") value = value.slice(0, 10);
      return {
        label: clean(f.label, 80),
        value,
        kind,
        dateRole: kind === "date" ? (f.date_role ?? "other") : null,
        confidence,
      };
    })
    .filter((f) => f.label && f.value)
    .slice(0, 40);

  return {
    title: clean(raw.title, 80),
    category: clean(raw.category, 40),
    summary: raw.summary.trim().slice(0, 1200),
    fields,
    tags: [...new Set(raw.tags.map((t) => clean(t, 30)).filter(Boolean))].slice(0, 5),
    fullText: raw.full_text.trim().slice(0, 25000),
    analyzedAt: new Date().toISOString(),
  };
}
