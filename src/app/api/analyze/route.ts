import { createClient } from "@/lib/supabase/server";
import { AnalyzeError, analyzeDocument, isAiConfigured } from "@/lib/ai/analyze-document";
import { DEFAULT_CATEGORIES, MAX_ANALYZE_BYTES } from "@/lib/ai/analysis-types";

// POST /api/analyze  (multipart: file, categories?)
// The browser decrypts a document and sends it here for one Claude request.
// Nothing is stored or logged; the result goes back to the browser, which
// encrypts it with the vault key.

export const maxDuration = 300;

const MEDIA_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // The proxy is not an authorization check: verify the user here.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return fail(401, "צריך להתחבר מחדש.");

  if (!isAiConfigured()) {
    return fail(503, "ניתוח AI עוד לא הוגדר בשרת (חסר ANTHROPIC_API_KEY).");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "הבקשה לא תקינה.");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail(400, "לא התקבל קובץ.");
  if (!MEDIA_TYPES.includes(file.type as MediaType)) {
    return fail(415, "אפשר לנתח רק PDF או תמונה (JPG, PNG, WEBP).");
  }
  if (file.size === 0) return fail(400, "הקובץ ריק.");
  if (file.size > MAX_ANALYZE_BYTES) return fail(413, "הקובץ גדול מ-4 מ״ב ולכן אי אפשר לנתח אותו.");

  // Optional: the user's own category names (decrypted in the browser).
  let categories: string[] = [...DEFAULT_CATEGORIES];
  const extra = form.get("categories");
  if (typeof extra === "string" && extra) {
    try {
      const parsed: unknown = JSON.parse(extra);
      if (Array.isArray(parsed)) {
        const custom = parsed
          .filter((c): c is string => typeof c === "string")
          .map((c) => c.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 50);
        categories = [...new Set([...custom, ...categories])];
      }
    } catch {
      // Ignore a malformed list and use the defaults.
    }
  }

  try {
    const analysis = await analyzeDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      mediaType: file.type as MediaType,
      categories,
    });
    return Response.json(analysis, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof AnalyzeError) return fail(err.status, err.message);
    return fail(500, "הניתוח נכשל. נסה שוב.");
  }
}
