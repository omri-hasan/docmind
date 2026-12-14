"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";

// Shown when a page fails to render. Logs only the error type, never its
// message, which could include document content.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("page error:", error instanceof Error ? error.name : typeof error);
  }, [error]);

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">אוי, משהו נתקע</h1>
      <p className="mt-2 text-muted">
        זה לא אתה, זה אנחנו. המסמכים שלך בטוחים ומוצפנים, שום דבר לא הלך לאיבוד. ננסה שוב? אם זה
        חוזר, רענון של הדף בדרך כלל מסדר את זה.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90"
        >
          בוא ננסה שוב
        </button>
        <Link
          href="/library"
          className="inline-flex min-h-11 items-center rounded-xl border border-stone-500 px-5 font-medium hover:bg-stone-50"
        >
          חזרה למסמכים
        </Link>
      </div>
    </main>
  );
}
