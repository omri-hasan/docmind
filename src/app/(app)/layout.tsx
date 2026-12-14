import Link from "next/link";
import { Suspense } from "react";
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

async function UserName() {
  const user = await getCurrentUser();
  return (
    <Link
      href="/settings"
      className="truncate text-sm text-muted hover:text-foreground"
      aria-label={`החשבון של ${user.displayName}, מעבר להגדרות`}
    >
      {user.displayName}
    </Link>
  );
}
