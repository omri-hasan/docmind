"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type DragEvent } from "react";
import { Camera, FileUp, LockKeyhole, X } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import {
  ACCEPT_ATTRIBUTE,
  checkFile,
  DocumentError,
  formatSize,
  uploadDocument,
  type UploadStep,
} from "@/lib/documents/client";

const STEP_LABELS: Record<UploadStep, string> = {
  encrypting: "מצפין את הקובץ במכשיר שלך…",
  uploading: "מעלה את הקובץ המוצפן…",
  saving: "שומר…",
};

export function UploadForm() {
  const { key, userId } = useVault();
  const router = useRouter();
  const fileInputId = useId();
  const cameraInputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string>();
  const [step, setStep] = useState<UploadStep | null>(null);
  const [dragging, setDragging] = useState(false);

  function choose(chosen: File | undefined) {
    if (!chosen) return;
    const problem = checkFile(chosen);
    setError(problem);
    setFile(problem ? null : chosen);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  async function upload() {
    if (!file) return;
    setError(undefined);
    try {
      const id = await uploadDocument(key, userId, file, setStep);
      // Next.js keeps this page alive (hidden) after navigating away, so reset
      // it now; otherwise coming back shows "שומר…" with the buttons disabled.
      setStep(null);
      setFile(null);
      router.push(`/documents/${id}`);
    } catch (err) {
      setError(err instanceof DocumentError ? err.message : "משהו השתבש. נסה שוב.");
      setStep(null);
    }
  }

  const busy = step !== null;

  return (
    <div className="space-y-5">
      {/* The whole area is the label of the file input: click, Enter or drop a file. */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          id={fileInputId}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          className="peer sr-only"
          disabled={busy}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <label
          htmlFor={fileInputId}
          className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${
            dragging ? "border-primary bg-primary/5" : "border-stone-500 bg-card hover:bg-stone-50"
          }`}
        >
          <FileUp size={40} className="text-primary" aria-hidden="true" />
          <span className="mt-3 text-lg font-semibold">בחירת קובץ</span>
          <span className="mt-1 text-sm text-muted">
            או גרירה לכאן. PDF או תמונה (JPG, PNG, WEBP), עד 20 מ״ב.
          </span>
        </label>
      </div>

      <div>
        <input
          id={cameraInputId}
          type="file"
          accept="image/*"
          capture="environment"
          className="peer sr-only"
          disabled={busy}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <label
          htmlFor={cameraInputId}
          className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-500 bg-card px-4 font-medium hover:bg-stone-50 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          <Camera size={20} aria-hidden="true" />
          צילום מסמך במצלמה
        </label>
      </div>

      {file && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="min-w-0">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-sm text-muted">{formatSize(file.size)}</p>
          </div>
          {!busy && (
            <button
              type="button"
              onClick={() => setFile(null)}
              aria-label={`הסרת הקובץ ${file.name}`}
              className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground"
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <FormMessage error={error} />
      <p role="status" className="min-h-6 text-sm text-muted">
        {step ? STEP_LABELS[step] : ""}
      </p>

      <button
        type="button"
        onClick={upload}
        disabled={!file || busy}
        aria-busy={busy}
        className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "רגע…" : "הצפנה והעלאה"}
      </button>

      <p className="flex items-start gap-2 text-sm text-muted">
        <LockKeyhole size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        הקובץ מוצפן במכשיר שלך לפני שהוא נשלח. בשרת נשמר רק עותק מוצפן.
      </p>
    </div>
  );
}
