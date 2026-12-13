"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileText, Image as ImageIcon, Upload } from "lucide-react";
import { FormMessage } from "@/components/form";
import { useVault } from "@/components/vault/vault-provider";
import { useCatalog } from "@/components/catalog/catalog-provider";
import {
  DocumentError,
  fileKind,
  formatDate,
  formatSize,
  listDocuments,
  STATUS_LABELS,
  type DocumentItem,
} from "@/lib/documents/client";

export function DocumentList() {
  const { key } = useVault();
  const { categoryName, tagNames } = useCatalog();
  const [documents, setDocuments] = useState<DocumentItem[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    listDocuments(key).then(setDocuments, (err) =>
      setError(err instanceof DocumentError ? err.message : "משהו השתבש. נסה שוב."),
    );
  }, [key]);

  if (error) return <FormMessage error={error} />;
  if (!documents) {
    return (
      <p role="status" className="py-10 text-center text-muted">
        טוען ומפענח את המסמכים…
      </p>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-500 bg-card px-6 py-14 text-center">
        <FileText size={40} className="text-primary" aria-hidden="true" />
        <p className="mt-4 font-medium">עוד אין כאן מסמכים</p>
        <p className="mt-1 text-sm text-muted">העלה מסמך ראשון, והוא יופיע כאן.</p>
        <Link
          href="/upload"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          <Upload size={18} aria-hidden="true" />
          העלאת מסמך
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">{documents.length} מסמכים</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {documents.map((doc) => {
          const Icon = fileKind(doc.meta) === "image" ? ImageIcon : FileText;
          const title = doc.meta?.title ?? "מסמך שלא ניתן לפענח";
          const category = categoryName(doc.meta?.categoryId) ?? doc.meta?.category;
          const tags = tagNames(doc.meta?.tagIds);
          return (
            <li key={doc.id}>
              <Link
                href={`/documents/${doc.id}`}
                className="flex h-full items-start gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary"
              >
                <Icon size={28} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{title}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {formatDate(doc.createdAt)}
                    {doc.meta && ` · ${formatSize(doc.meta.size)}`}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {category && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-900">
                        {category}
                      </span>
                    )}
                    {doc.status !== "ready" && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {STATUS_LABELS[doc.status]}
                      </span>
                    )}
                    {tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-slate-400 px-2.5 py-0.5 text-xs text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                    {tags.length > 3 && (
                      <span className="px-1 text-xs text-muted">ועוד {tags.length - 3}</span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
