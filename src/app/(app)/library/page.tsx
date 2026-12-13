import type { Metadata } from "next";
import Link from "next/link";
import { Upload } from "lucide-react";
import { DocumentList } from "./document-list";

export const metadata: Metadata = { title: "המסמכים שלי · DocMind" };

export default function LibraryPage() {
  return (
    <section className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">המסמכים שלי</h1>
        <Link
          href="/upload"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
        >
          <Upload size={18} aria-hidden="true" />
          העלאה
        </Link>
      </div>
      <DocumentList />
    </section>
  );
}
