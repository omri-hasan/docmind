import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut, ShieldCheck, Tags } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "../../login/actions";
import { AccountActivity } from "./account-activity";
import { ChangePassphrase } from "./change-passphrase";
import { DeleteAccount } from "./delete-account";

export const metadata: Metadata = { title: "הגדרות · DocMind" };

export default function SettingsPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">הגדרות</h1>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-semibold">החשבון שלי</h2>
        <Suspense
          fallback={
            <div className="mt-4 h-12 animate-pulse rounded bg-border">
              <span className="sr-only">טוען…</span>
            </div>
          }
        >
          <AccountDetails />
        </Suspense>
      </div>

      <Link
        href="/settings/catalog"
        className="flex min-h-11 items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6 hover:bg-stone-50"
      >
        <span>
          <span className="block font-semibold">קטגוריות ותגיות</span>
          <span className="mt-1 block text-sm text-muted">הוספה, שינוי שם ומחיקה</span>
        </span>
        <Tags size={20} aria-hidden="true" className="shrink-0 text-muted" />
      </Link>

      <ChangePassphrase />

      <Suspense fallback={null}>
        <AccountActivity />
      </Suspense>

      <Link
        href="/privacy"
        className="flex min-h-11 items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6 hover:bg-stone-50"
      >
        <span>
          <span className="block font-semibold">פרטיות ואבטחה</span>
          <span className="mt-1 block text-sm text-muted">מה נשמר, מה מוצפן ומי יכול לראות</span>
        </span>
        <ShieldCheck size={20} aria-hidden="true" className="shrink-0 text-muted" />
      </Link>

      <form action={signOut}>
        <button
          type="submit"
          className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 font-medium text-red-700 transition hover:bg-red-50"
        >
          <LogOut size={18} aria-hidden="true" />
          התנתקות
        </button>
      </form>

      <DeleteAccount />

      <p className="text-sm md:hidden">
        <Link href="/accessibility" className="text-muted underline underline-offset-2">
          הצהרת נגישות
        </Link>
      </p>
    </section>
  );
}

async function AccountDetails() {
  const user = await getCurrentUser();
  return (
    <dl className="mt-4 space-y-3 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">שם</dt>
        <dd className="font-medium">{user.displayName}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">אימייל</dt>
        <dd className="font-medium" dir="ltr">
          {user.email}
        </dd>
      </div>
    </dl>
  );
}
