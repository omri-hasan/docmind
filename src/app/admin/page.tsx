import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EyeOff } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AuditLog, type AuditRow } from "./audit-log";
import { BlockButton } from "./block-button";

export const metadata: Metadata = { title: "ניהול המערכת · DocMind" };

// Admin screen. It shows counts and account details only: the functions it
// calls (migration 0010) never return document content, and the content is
// encrypted anyway. Every function re-checks on the database that the caller
// is an admin, so this page is not the security boundary.
export default function AdminPage() {
  return (
    <>
      <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 px-4 md:px-6">
        <Link href="/library">
          <Logo />
        </Link>
        <Link href="/library" className="text-sm text-muted underline underline-offset-2 hover:text-foreground">
          חזרה למסמכים שלי
        </Link>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold">ניהול המערכת</h1>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted">
            <EyeOff size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            המסך הזה מציג מספרים ופרטי חשבון בלבד. תוכן המסמכים, השמות, הסיכומים והשיחות מוצפנים אצל כל משתמש,
            ולכן גם מנהל לא יכול לראות אותם.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-2xl bg-border">
              <span className="sr-only">טוען…</span>
            </div>
          }
        >
          <AdminContent />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

type Overview = {
  users_total: number;
  users_new_7d: number;
  users_blocked: number;
  vaults_total: number;
  documents_total: number;
  documents_new_7d: number;
  documents_failed: number;
  storage_bytes: number;
  ai_analyze_24h: number;
  ai_chat_24h: number;
  reminders_total: number;
};

type AdminUser = {
  user_id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
  last_sign_in_at: string | null;
  blocked_at: string | null;
  documents: number;
  storage_bytes: number;
  ai_requests_24h: number;
};

async function AdminContent() {
  const me = await getCurrentUser();
  if (!me.isAdmin) {
    return (
      <div role="alert" className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-semibold">אין לך הרשאה למסך הזה</h2>
        <p className="mt-2 text-sm text-muted">המסך מיועד למנהלי המערכת בלבד.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [overviewRes, usersRes, auditRes] = await Promise.all([
    supabase.rpc("admin_overview"),
    supabase.rpc("admin_users"),
    supabase.rpc("admin_audit_log"),
  ]);
  if (overviewRes.error || usersRes.error) {
    console.error("admin: load failed", overviewRes.error?.code, usersRes.error?.code);
    return (
      <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-6 text-red-900">
        לא הצלחנו לטעון את נתוני הניהול. אם עוד לא הרצת את קובץ ה-SQL 0010_admin.sql ב-Supabase, הרץ אותו ונסה שוב.
      </div>
    );
  }

  if (auditRes.error) console.error("admin: audit log failed", auditRes.error.code);

  const o = overviewRes.data as Overview;
  const users = (usersRes.data ?? []) as AdminUser[];

  const stats: { label: string; value: string; note?: string }[] = [
    { label: "משתמשים", value: num(o.users_total), note: `${num(o.users_new_7d)} חדשים השבוע` },
    { label: "כספות פעילות", value: num(o.vaults_total), note: "משתמשים שיצרו כספת" },
    { label: "מסמכים", value: num(o.documents_total), note: `${num(o.documents_new_7d)} הועלו השבוע` },
    { label: "נפח אחסון", value: bytes(o.storage_bytes), note: "קבצים מוצפנים" },
    { label: "ניתוחי AI ב-24 שעות", value: num(o.ai_analyze_24h) },
    { label: "שאלות ב-24 שעות", value: num(o.ai_chat_24h) },
    { label: "ניתוחים שנכשלו", value: num(o.documents_failed) },
    { label: "חשבונות מושהים", value: num(o.users_blocked) },
  ];

  return (
    <>
      <section aria-labelledby="overview-title">
        <h2 id="overview-title" className="mb-3 text-lg font-semibold">
          תמונת מצב
        </h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
              <dt className="text-sm text-muted">{s.label}</dt>
              <dd className="mt-1 text-2xl font-bold">{s.value}</dd>
              {s.note && <dd className="mt-1 text-xs text-muted">{s.note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="users-title">
        <h2 id="users-title" className="mb-3 text-lg font-semibold">
          משתמשים ({num(users.length)})
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">רשימת המשתמשים, החדשים קודם</caption>
            <thead className="border-b border-border text-start text-muted">
              <tr>
                <th scope="col" className="p-3 text-start font-medium">משתמש</th>
                <th scope="col" className="p-3 text-start font-medium">הצטרף</th>
                <th scope="col" className="p-3 text-start font-medium">כניסה אחרונה</th>
                <th scope="col" className="p-3 text-start font-medium">מסמכים</th>
                <th scope="col" className="p-3 text-start font-medium">נפח</th>
                <th scope="col" className="p-3 text-start font-medium">AI ב-24 שעות</th>
                <th scope="col" className="p-3 text-start font-medium">מצב</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const label = u.display_name || u.email;
                const isMe = u.user_id === me.id;
                return (
                  <tr key={u.user_id} className="border-b border-border last:border-0">
                    <th scope="row" className="p-3 text-start font-normal">
                      <span className="block font-medium">
                        {label}
                        {u.role === "admin" && (
                          <span className="ms-2 rounded-full bg-accent px-2 py-0.5 text-xs">מנהל</span>
                        )}
                      </span>
                      <span className="block text-xs text-muted" dir="ltr">
                        {u.email}
                      </span>
                    </th>
                    <td className="p-3">{date(u.created_at)}</td>
                    <td className="p-3">{u.last_sign_in_at ? date(u.last_sign_in_at) : "אף פעם"}</td>
                    <td className="p-3">{num(u.documents)}</td>
                    <td className="p-3">{bytes(u.storage_bytes)}</td>
                    <td className="p-3">{num(u.ai_requests_24h)}</td>
                    <td className="p-3">
                      {isMe ? (
                        <span className="text-muted">החשבון שלך</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          {u.blocked_at && <span className="font-medium text-amber-800">מושהה</span>}
                          <BlockButton userId={u.user_id} label={label} blocked={Boolean(u.blocked_at)} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <AuditLog rows={(auditRes.data ?? []) as AuditRow[]} errorCode={auditRes.error?.code} />
    </>
  );
}

const numberFormat = new Intl.NumberFormat("he-IL");
const num = (n: number) => numberFormat.format(Number(n) || 0);

function bytes(n: number) {
  const v = Number(n) || 0;
  if (v < 1024 * 1024) return `${numberFormat.format(Math.round(v / 1024))} ק״ב`;
  if (v < 1024 * 1024 * 1024) return `${(v / 1024 / 1024).toFixed(1)} מ״ב`;
  return `${(v / 1024 / 1024 / 1024).toFixed(2)} ג״ב`;
}

const dateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", year: "numeric" });
const date = (iso: string) => dateFormat.format(new Date(iso));
