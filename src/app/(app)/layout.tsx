import Link from "next/link";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { CatalogProvider } from "@/components/catalog/catalog-provider";
import { LockButton, VaultGate } from "@/components/vault/vault-gate";
import { VaultProvider } from "@/components/vault/vault-provider";
import { ReminderBell } from "@/components/reminders/reminder-bell";
import { getCurrentUser } from "@/lib/auth";
import { BottomNav, SideNav } from "./nav";

// Shell for every signed-in page. The proxy already redirects signed-out
// visitors to /login; getCurrentUser() below checks again on the server.
// Page content is shown only once the user's vault is unlocked.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <VaultProvider>
      <div className="flex min-h-full flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur md:px-6">
          <Link href="/library" className="shrink-0">
            <Logo />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <ReminderBell />
            <LockButton />
            <Suspense
              fallback={
                <span className="h-4 w-24 animate-pulse rounded bg-border">
                  <span className="sr-only">טוען…</span>
                </span>
              }
            >
              <UserName />
            </Suspense>
          </div>
        </header>

        <div className="flex flex-1">
          <SideNav />
          <main id="main" className="min-w-0 flex-1 p-4 pb-24 md:p-8">
            <Suspense fallback={null}>
              <BlockedNotice />
            </Suspense>
            <VaultGate>
              <CatalogProvider>{children}</CatalogProvider>
            </VaultGate>
          </main>
        </div>

        <BottomNav />
      </div>
    </VaultProvider>
  );
}

// A suspended account can still read its documents, but cannot upload or use AI.
async function BlockedNotice() {
  const user = await getCurrentUser();
  if (!user.isBlocked) return null;
  return (
    <div role="status" className="mx-auto mb-6 max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-semibold">החשבון שלך הושהה</p>
      <p className="mt-1">
        אפשר לצפות במסמכים ולהוריד אותם, אבל אי אפשר להעלות מסמכים חדשים או להשתמש בניתוח ובשאלות. לבירור
        אפשר לפנות אלינו דרך{" "}
        <Link href="/accessibility" className="underline underline-offset-2">
          פרטי הקשר בהצהרת הנגישות
        </Link>
        .
      </p>
    </div>
  );
}

async function UserName() {
  const user = await getCurrentUser();
  return (
    <>
      {user.isAdmin && (
        <Link
          href="/admin"
          className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          <ShieldCheck size={18} aria-hidden="true" />
          <span className="hidden sm:inline">ניהול</span>
          <span className="sr-only sm:hidden">ניהול המערכת</span>
        </Link>
      )}
      <Link
      href="/settings"
      className="truncate text-sm text-muted hover:text-foreground"
      aria-label={`החשבון של ${user.displayName}, מעבר להגדרות`}
    >
      {user.displayName}
      </Link>
    </>
  );
}
