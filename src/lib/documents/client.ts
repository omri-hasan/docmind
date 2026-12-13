import { createClient } from "@/lib/supabase/client";
import { decryptBytes, decryptText, encryptBytes, encryptText } from "@/lib/vault/crypto";
import type { DocumentAnalysis } from "@/lib/ai/analysis-types";

// Browser-side document storage. Every file and every piece of metadata is
// encrypted with the vault key before it leaves the device; the server only
// stores ciphertext. Row Level Security and storage policies keep each user
// inside their own rows and folder.

const BUCKET = "documents";
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export const ACCEPTED_TYPES: Record<string, "pdf" | "image"> = {
  "application/pdf": "pdf",
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
};
export const ACCEPT_ATTRIBUTE = Object.keys(ACCEPTED_TYPES).join(",");

export type DocumentStatus = "uploaded" | "processing" | "needs_review" | "ready" | "failed";

/** Encrypted together as `meta_enc`. */
export type DocumentMeta = {
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  /** Claude's suggested category name, until the user confirms one. */
  category?: string;
  /** The confirmed category (an id in the user's catalog). */
  categoryId?: string;
  /** Tag ids in the user's catalog. */
  tagIds?: string[];
};

export type DocumentItem = {
  id: string;
  status: DocumentStatus;
  filePath: string;
  createdAt: string;
  /** Null when the metadata could not be decrypted. */
  meta: DocumentMeta | null;
  /** Only loaded by getDocument. Null when there is none or it could not be decrypted. */
  analysis?: DocumentAnalysis | null;
};

type DocumentRow = {
  id: string;
  status: DocumentStatus;
  file_path: string;
  meta_enc: string;
  created_at: string;
  analysis_enc?: string | null;
};

const COLUMNS = "id,status,file_path,meta_enc,created_at";

/** An error whose message is safe to show the user (Hebrew). */
export class DocumentError extends Error {}

let client: ReturnType<typeof createClient> | null = null;
function supabase() {
  client ??= createClient();
  return client;
}

export const context = (id: string, field: "file" | "meta" | "analysis") =>
  `document:${id}:${field}`;

export function supabaseClient() {
  return supabase();
}

function titleFromFileName(name: string) {
  const base = name.replace(/\.[^.]+$/, "").trim();
  return base || "מסמך ללא שם";
}

/** Returns a Hebrew problem description, or undefined if the file is acceptable. */
export function checkFile(file: File): string | undefined {
  if (!ACCEPTED_TYPES[file.type]) return "אפשר להעלות רק PDF או תמונה (JPG, PNG, WEBP).";
  if (file.size === 0) return "הקובץ ריק.";
  if (file.size > MAX_FILE_BYTES) return "הקובץ גדול מדי. הגודל המקסימלי הוא 20 מ״ב.";
  return undefined;
}

export type UploadStep = "encrypting" | "uploading" | "saving";

/** Encrypts and uploads a file, creates its row, and returns the new document id. */
export async function uploadDocument(
  key: CryptoKey,
  userId: string,
  file: File,
  onStep?: (step: UploadStep) => void,
): Promise<string> {
  const problem = checkFile(file);
  if (problem) throw new DocumentError(problem);

  const id = crypto.randomUUID();
  const path = `${userId}/${id}`;

  onStep?.("encrypting");
  const encryptedFile = await encryptBytes(
    key,
    new Uint8Array(await file.arrayBuffer()),
    context(id, "file"),
  );
  const meta: DocumentMeta = {
    title: titleFromFileName(file.name),
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
  };
  const metaEnc = await encryptText(key, JSON.stringify(meta), context(id, "meta"));

  onStep?.("uploading");
  const { error: uploadError } = await supabase()
    .storage.from(BUCKET)
    .upload(path, new Blob([encryptedFile], { type: "application/octet-stream" }), {
      contentType: "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw new DocumentError("העלאת הקובץ נכשלה. בדוק את החיבור ונסה שוב.");

  onStep?.("saving");
  const { error: insertError } = await supabase().from("documents").insert({
    id,
    file_path: path,
    file_size: encryptedFile.byteLength,
    meta_enc: metaEnc,
  });
  if (insertError) {
    await supabase().storage.from(BUCKET).remove([path]);
    throw new DocumentError("שמירת המסמך נכשלה. נסה שוב.");
  }
  return id;
}

async function toItem(key: CryptoKey, row: DocumentRow): Promise<DocumentItem> {
  let meta: DocumentMeta | null = null;
  try {
    meta = JSON.parse(await decryptText(key, row.meta_enc, context(row.id, "meta")));
  } catch {
    meta = null;
  }
  return {
    id: row.id,
    status: row.status,
    filePath: row.file_path,
    createdAt: row.created_at,
    meta,
  };
}

export async function listDocuments(key: CryptoKey): Promise<DocumentItem[]> {
  const { data, error } = await supabase()
    .from("documents")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .returns<DocumentRow[]>();
  if (error) throw new DocumentError("לא הצלחנו לטעון את המסמכים. נסה שוב.");
  return Promise.all(data.map((row) => toItem(key, row)));
}

export async function getDocument(key: CryptoKey, id: string): Promise<DocumentItem | null> {
  const { data, error } = await supabase()
    .from("documents")
    .select(`${COLUMNS},analysis_enc`)
    .eq("id", id)
    .maybeSingle<DocumentRow>();
  if (error) throw new DocumentError("לא הצלחנו לטעון את המסמך. נסה שוב.");
  if (!data) return null;
  const item = await toItem(key, data);
  item.analysis = null;
  if (data.analysis_enc) {
    try {
      item.analysis = JSON.parse(
        await decryptText(key, data.analysis_enc, context(id, "analysis")),
      );
    } catch {
      item.analysis = null;
    }
  }
  return item;
}

/**
 * Decrypts the analysis (fields, summary, full text) of every document that has
 * one, for searching in the browser. Loaded after the list so it appears fast.
 */
export async function loadAnalyses(key: CryptoKey): Promise<Map<string, DocumentAnalysis>> {
  const { data, error } = await supabase()
    .from("documents")
    .select("id,analysis_enc")
    .not("analysis_enc", "is", null)
    .returns<{ id: string; analysis_enc: string }[]>();
  if (error) throw new DocumentError("לא הצלחנו לטעון את תוכן המסמכים לחיפוש.");
  const entries = await Promise.all(
    data.map(async (row) => {
      try {
        const analysis: DocumentAnalysis = JSON.parse(
          await decryptText(key, row.analysis_enc, context(row.id, "analysis")),
        );
        return [row.id, analysis] as const;
      } catch {
        return null;
      }
    }),
  );
  return new Map(entries.filter((e) => e !== null));
}

/** Downloads the encrypted file and decrypts it in the browser. */
export async function openDocumentFile(key: CryptoKey, item: DocumentItem): Promise<Blob> {
  const { data, error } = await supabase().storage.from(BUCKET).download(item.filePath);
  if (error || !data) throw new DocumentError("לא הצלחנו להוריד את הקובץ. נסה שוב.");
  try {
    const plain = await decryptBytes(
      key,
      new Uint8Array(await data.arrayBuffer()),
      context(item.id, "file"),
    );
    return new Blob([plain], { type: item.meta?.mimeType ?? "application/octet-stream" });
  } catch {
    throw new DocumentError("לא הצלחנו לפענח את הקובץ.");
  }
}

/** Saves the reviewed metadata and fields and marks the document ready. */
export async function saveReview(
  key: CryptoKey,
  item: DocumentItem,
  meta: DocumentMeta,
  analysis: DocumentAnalysis,
): Promise<DocumentItem> {
  const update = {
    status: "ready" as const,
    meta_enc: await encryptText(key, JSON.stringify(meta), context(item.id, "meta")),
    analysis_enc: await encryptText(key, JSON.stringify(analysis), context(item.id, "analysis")),
  };
  const { error } = await supabase().from("documents").update(update).eq("id", item.id);
  if (error) throw new DocumentError("השמירה נכשלה. נסה שוב.");
  return { ...item, status: "ready", meta, analysis };
}

export async function deleteDocument(item: DocumentItem) {
  const { error } = await supabase().from("documents").delete().eq("id", item.id);
  if (error) throw new DocumentError("המחיקה נכשלה. נסה שוב.");
  // The row is gone, so the file is unreachable either way; remove it too.
  await supabase().storage.from(BUCKET).remove([item.filePath]);
}

// ── display helpers ─────────────────────────────────────────────────────────

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  uploaded: "ממתין לעיבוד",
  processing: "בעיבוד",
  needs_review: "ממתין לסקירה",
  ready: "מוכן",
  failed: "העיבוד נכשל",
};

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ק״ב`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} מ״ב`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "medium" }).format(new Date(iso));
}

export function fileKind(meta: DocumentMeta | null) {
  return meta ? ACCEPTED_TYPES[meta.mimeType] ?? "pdf" : "pdf";
}
