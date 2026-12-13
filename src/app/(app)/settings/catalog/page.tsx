import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogManager } from "./catalog-manager";

export const metadata: Metadata = { title: "קטגוריות ותגיות · DocMind" };

export default function CatalogPage() {
  return (
    <section className="mx-auto max-w-2xl">
      <Link
        href="/settings"
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowRight size={16} aria-hidden="true" />
        חזרה להגדרות
      </Link>
      <h1 className="text-2xl font-bold">קטגוריות ותגיות</h1>
      <p className="mt-1 text-muted">
        השמות מוצפנים במכשיר שלך, כמו המסמכים עצמם. אפשר להוסיף, לשנות שם ולמחוק.
      </p>
      <CatalogManager />
    </section>
  );
}
