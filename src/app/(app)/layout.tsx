import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { BottomNav, SideNav } from "./nav";

// Shell for every signed-in page. The proxy already redirects signed-out
// visitors to /login; getCurrentUser() below checks again on the server.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-card px-4">
        <Link href="/library" className="text-lg font-bold">
          DocMind
        </Link>
        <Suspense
          fallback={
            <span className="h-4 w-24 animate-pulse rounded bg-border">
              <span className="sr-only">טוען…</span>
            </span>
          }
        >
          <UserName />
        </Suspense>
      </header>

      <div className="flex flex-1">
        <SideNav />
        <main id="main" className="flex-1 p-4 pb-24 md:p-8">
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  );
}

async function UserName() {
  const user = await getCurrentUser();
  return (
    <Link
      href="/settings"
      className="max-w-[50%] truncate text-sm text-muted hover:text-foreground"
      aria-label={`החשבון של ${user.displayName}, מעבר להגדרות`}
    >
      {user.displayName}
    </Link>
  );
}
