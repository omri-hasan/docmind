import {
  ANALYZE_IMAGE_MAX_EDGE,
  MAX_ANALYZE_BYTES,
  type DocumentAnalysis,
} from "@/lib/ai/analysis-types";
import { encryptText } from "@/lib/vault/crypto";
import {
  context,
  DocumentError,
  openDocumentFile,
  supabaseClient,
  type DocumentItem,
  type DocumentMeta,
} from "@/lib/documents/client";

// Browser side of AI analysis (milestone 3):
// decrypt the file → shrink images → send to /api/analyze for one request →
// encrypt the result with the vault key → save it. The server never stores it.

async function setStatus(id: string, status: DocumentItem["status"]) {
  await supabaseClient().from("documents").update({ status }).eq("id", id);
}

/** Re-encodes an image as JPEG with its long edge at most ANALYZE_IMAGE_MAX_EDGE. */
async function shrinkImage(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, ANALYZE_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new DocumentError("לא הצלחנו להכין את התמונה לניתוח.");
  ctx.fillStyle = "#fff"; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const out = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!out) throw new DocumentError("לא הצלחנו להכין את התמונה לניתוח.");
  return out;
}

async function prepareFile(item: DocumentItem, key: CryptoKey): Promise<Blob> {
  const blob = await openDocumentFile(key, item);
  const type = item.meta?.mimeType ?? blob.type;
  const prepared = type.startsWith("image/") ? await shrinkImage(blob) : blob;
  if (prepared.size > MAX_ANALYZE_BYTES) {
    throw new DocumentError(
      "הקובץ גדול מ-4 מ״ב, ולכן אי אפשר לנתח אותו אוטומטית. אפשר עדיין לצפות בו ולהוריד אותו.",
    );
  }
  return prepared;
}

/** Runs AI analysis for one document and returns the updated item. */
export async function analyzeDocument(
  key: CryptoKey,
  item: DocumentItem,
  customCategories: string[] = [],
): Promise<DocumentItem> {
  await setStatus(item.id, "processing");
  try {
    const file = await prepareFile(item, key);
    const form = new FormData();
    form.append("file", file, "document");
    if (customCategories.length) form.append("categories", JSON.stringify(customCategories));

    let response: Response;
    try {
      response = await fetch("/api/analyze", { method: "POST", body: form });
    } catch {
      throw new DocumentError("אין חיבור לשרת. בדוק את האינטרנט ונסה שוב.");
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || !body || typeof body !== "object") {
      const message =
        body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : "הניתוח נכשל. נסה שוב.";
      throw new DocumentError(message);
    }
    const analysis = body as DocumentAnalysis;

    // A document the user already reviewed keeps the title they chose.
    const reviewed = Boolean(item.meta?.categoryId);
    const meta: DocumentMeta | null = item.meta
      ? {
          ...item.meta,
          title: reviewed ? item.meta.title : analysis.title || item.meta.title,
          category: analysis.category,
        }
      : null;

    const update: Record<string, string> = {
      status: "needs_review",
      analysis_enc: await encryptText(key, JSON.stringify(analysis), context(item.id, "analysis")),
    };
    if (meta) update.meta_enc = await encryptText(key, JSON.stringify(meta), context(item.id, "meta"));

    const { error } = await supabaseClient().from("documents").update(update).eq("id", item.id);
    if (error) throw new DocumentError("שמירת תוצאות הניתוח נכשלה. נסה שוב.");

    return { ...item, status: "needs_review", meta, analysis };
  } catch (err) {
    await setStatus(item.id, "failed").catch(() => undefined);
    throw err instanceof DocumentError ? err : new DocumentError("הניתוח נכשל. נסה שוב.");
  }
}
