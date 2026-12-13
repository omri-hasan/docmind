import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "שגיאה בהתחברות · DocMind" };

export default function AuthErrorPage() {
  return (
    <main id="main" className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold">לא הצלחנו להשלים את ההתחברות</h1>
        <p className="mt-3 text-muted">
          ייתכן שהקישור כבר נוצל או שפג תוקפו, או שההתחברות בוטלה. אפשר לנסות שוב.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          חזרה להתחברות
        </Link>
      </div>
    </main>
  );
}
