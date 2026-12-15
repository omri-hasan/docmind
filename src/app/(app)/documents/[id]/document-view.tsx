"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Download, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import { useCatalog } from "@/components/catalog/catalog-provider";
import { analyzeDocument } from "@/lib/documents/analyze";
import { AnalysisPanel } from "./analysis-panel";
import { ReviewForm } from "./review-form";
import { DocumentChat } from "./document-chat";
import { DocumentReminders } from "./document-reminders";
import { ShareButton } from "./share-button";
import {
  deleteDocument,
  DocumentError,
  fileKind,
  formatDate,
  formatSize,
  getDocument,
  openDocumentFile,
  STATUS_LABELS,
  type DocumentItem,
} from "@/lib/documents/client";

const errorText = (err: unknown) =>
  err instanceof DocumentError ? err.message : "משהו השתבש. נסה שוב.";

export function DocumentView({ id }: { id: string }) {
  const { key } = useVault();
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentItem | null | undefined>(undefined);
  const [fileUrl, setFileUrl] = useState<string>();
  const [fileBlob, setFileBlob] = useState<Blob>();
  const [error, setError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const autoStarted = useRef(false);
  const [editing, setEditing] = useState(false);
  const focusHeadingNext = useRef(false);
  const setFocusHeading = (value: boolean) => {
    focusHeadingNext.current = value;
  };
  const { catalog, categoryName, tagNames } = useCatalog();
  const catalogRef = useRef(catalog);
  useEffect(() => {
    catalogRef.current = catalog;
  }, [catalog]);

  // After saving the review, the form disappears: move focus to the result.
  useEffect(() => {
    if (!focusHeadingNext.current) return;
    focusHeadingNext.current = false;
    document.getElementById("analysis-heading")?.focus();
  });

  const runAnalysis = useCallback(
    async (item: DocumentItem) => {
      setAnalyzing(true);
      setEditing(false);
      setAnalysisError(undefined);
      setAnnouncement("הניתוח התחיל.");
      setDoc({ ...item, status: "processing" });
      try {
        // The user's own categories are offered to Claude alongside the defaults.
        const names = catalogRef.current?.categories.map((c) => c.name) ?? [];
        const updated = await analyzeDocument(key, item, names);
        setDoc(updated);
        setAnnouncement("הניתוח הסתיים. אפשר לבדוק ולאשר את הפרטים.");
      } catch (err) {
        setDoc({ ...item, status: "failed" });
        setAnalysisError(errorText(err));
        setAnnouncement("הניתוח נכשל.");
      } finally {
        setAnalyzing(false);
      }
    },
    [key],
  );

  // A freshly uploaded document is analyzed automatically, once.
  useEffect(() => {
    if (doc && doc.status === "uploaded" && !autoStarted.current) {
      autoStarted.current = true;
      void runAnalysis(doc);
    }
  }, [doc, runAnalysis]);

  // Load the record, then download and decrypt the file in the browser.
  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    (async () => {
      try {
        const item = await getDocument(key, id);
        if (cancelled) return;
        setDoc(item);
        if (!item) return;
        const blob = await openDocumentFile(key, item);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setFileUrl(url);
        setFileBlob(blob);
      } catch (err) {
        if (!cancelled) setError(errorText(err));
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, id]);

  const title = doc?.meta?.title ?? "מסמך";
  useEffect(() => {
    document.title = `${title} · DocMind`;
  }, [title]);

  useEffect(() => {
    if (confirmDelete) confirmButton.current?.focus();
  }, [confirmDelete]);

  async function remove() {
    if (!doc) return;
    setDeleting(true);
    try {
      await deleteDocument(doc);
      router.push("/library");
    } catch (err) {
      setError(errorText(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const back = (
    <Link
      href="/library"
      className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-foreground"
    >
      <ArrowRight size={16} aria-hidden="true" />
      חזרה למסמכים
    </Link>
  );

  if (doc === undefined && !error) {
    return (
      <p role="status" className="py-10 text-center text-muted">
        טוען ומפענח את המסמך…
      </p>
    );
  }

  if (doc === null) {
    return (
      <section className="mx-auto max-w-3xl">
        {back}
        <h1 className="text-2xl font-bold">המסמך לא נמצא</h1>
        <p className="mt-2 text-muted">ייתכן שהוא נמחק.</p>
      </section>
    );
  }

  const meta = doc?.meta;
  return (
    <section className="mx-auto max-w-4xl">
      {back}
      <h1 className="text-2xl font-bold break-words">{title}</h1>

      {doc && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1">
            <dt className="text-muted">הועלה:</dt>
            <dd>{formatDate(doc.createdAt)}</dd>
          </div>
          {meta && (
            <>
              <div className="flex gap-1">
                <dt className="text-muted">קובץ:</dt>
                <dd className="break-all">{meta.fileName}</dd>
              </div>
              <div className="flex gap-1">
                <dt className="text-muted">גודל:</dt>
                <dd>{formatSize(meta.size)}</dd>
              </div>
            </>
          )}
          <div className="flex gap-1">
            <dt className="text-muted">מצב:</dt>
            <dd>{STATUS_LABELS[doc.status]}</dd>
          </div>
        </dl>
      )}

      <div className="mt-4">
        <FormMessage error={error} />
      </div>

      {doc && (
        <div className="mt-4 flex flex-wrap gap-2">
          {fileUrl && meta && (
            <a
              href={fileUrl}
              download={meta.fileName}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-4 font-medium hover:bg-stone-50"
            >
              <Download size={18} aria-hidden="true" />
              הורדה
            </a>
          )}
          {fileBlob && meta && <ShareButton blob={fileBlob} fileName={meta.fileName} title={title} />}
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-4 font-medium text-red-800 hover:bg-red-50"
            >
              <Trash2 size={18} aria-hidden="true" />
              מחיקה
            </button>
          ) : (
            <div
              role="group"
              aria-label="אישור מחיקה"
              className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 px-3 py-2"
            >
              <span className="text-sm text-red-800">למחוק את המסמך לצמיתות? אי אפשר לבטל.</span>
              <button
                ref={confirmButton}
                type="button"
                onClick={remove}
                disabled={deleting}
                aria-busy={deleting}
                className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white disabled:opacity-60"
              >
                {deleting ? "מוחק…" : "כן, למחוק"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="min-h-11 rounded-lg px-4 font-medium hover:bg-red-100"
              >
                ביטול
              </button>
            </div>
          )}
        </div>
      )}

      {doc &&
        (!analyzing && !analysisError && (editing || (doc.status === "needs_review" && doc.analysis)) ? (
          <ReviewForm
            doc={doc}
            editing={editing}
            onSaved={(updated) => {
              setDoc(updated);
              setEditing(false);
              setAnnouncement("הפרטים נשמרו.");
              setFocusHeading(true);
            }}
            onCancel={() => {
              setEditing(false);
              setFocusHeading(true);
            }}
          />
        ) : (
          <AnalysisPanel
            analysis={doc.analysis}
            status={doc.status}
            running={analyzing}
            error={analysisError}
            announcement={announcement}
            categoryLabel={
              categoryName(doc.meta?.categoryId) ?? doc.meta?.category ?? doc.analysis?.category
            }
            tags={doc.meta?.tagIds ? tagNames(doc.meta.tagIds) : (doc.analysis?.tags ?? [])}
            onAnalyze={() => void runAnalysis(doc)}
            onEdit={() => {
              setAnalysisError(undefined);
              setEditing(true);
            }}
          />
        ))}

      {doc && !analyzing && doc.analysis && <DocumentReminders doc={doc} />}
      {doc && !analyzing && <DocumentChat doc={doc} />}

      {doc && !fileUrl && !error && (
        <p role="status" className="mt-6 text-muted">
          מפענח את הקובץ…
        </p>
      )}

      {fileUrl && meta && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
          {fileKind(meta) === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- a decrypted local blob, not a remote image
            <img src={fileUrl} alt={`צילום המסמך: ${title}`} className="mx-auto max-h-[75vh] w-auto" />
          ) : (
            <>
              <iframe src={fileUrl} title={`תצוגת המסמך: ${title}`} className="h-[75vh] w-full" />
              <p className="border-t border-border p-3 text-sm text-muted">
                לא רואים את המסמך? בטלפון חלק מהדפדפנים לא מציגים PDF בתוך הדף. אפשר ללחוץ על
                &quot;הורדה&quot; ולפתוח אותו.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
