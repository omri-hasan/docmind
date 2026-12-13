import { Suspense } from "react";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

type Status = { ok: boolean; label: string };

async function checkSupabase(): Promise<Status> {
  if (!isSupabaseConfigured) {
    return { ok: false, label: "לא מוגדר: חסרים משתני סביבה" };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
    });
    return res.ok
      ? { ok: true, label: "מחובר" }
      : { ok: false, label: `שגיאה (${res.status})` };
  } catch {
    return { ok: false, label: "לא ניתן להתחבר לשרת" };
  }
}

// Checked at request time (uncached fetch); streamed in behind a placeholder.
async function SupabaseStatus() {
  return <StatusRow name="Supabase" status={await checkSupabase()} />;
}

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="text-3xl font-bold">DocMind</h1>
        <p className="mt-2 text-muted">
          המסמכים האישיים שלך, מסודרים, מוצפנים ונגישים בשאלה אחת.
        </p>

        <section className="mt-8 border-t border-border pt-6">
          <h2 className="text-sm font-semibold text-muted">מצב המערכת</h2>
          <ul className="mt-3 space-y-2">
            <StatusRow name="אפליקציה" status={{ ok: true, label: "פועלת" }} />
            <Suspense
              fallback={<StatusRow name="Supabase" status={{ ok: false, label: "בודק…" }} />}
            >
              <SupabaseStatus />
            </Suspense>
          </ul>
        </section>
      </div>
    </main>
  );
}

function StatusRow({ name, status }: { name: string; status: Status }) {
  return (
    <li className="flex items-center justify-between">
      <span>{name}</span>
      <span
        className={`rounded-full px-3 py-1 text-sm ${
          status.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
        }`}
      >
        {status.label}
      </span>
    </li>
  );
}
