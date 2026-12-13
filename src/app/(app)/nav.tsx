"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderOpen, MessageCircle, Settings, Upload, type LucideIcon } from "lucide-react";

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/library", label: "המסמכים שלי", icon: FolderOpen },
  { href: "/upload", label: "העלאה", icon: Upload },
  { href: "/ask", label: "שאל את DocMind", icon: MessageCircle },
  { href: "/settings", label: "הגדרות", icon: Settings },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

// Desktop: a column on the right side (start side in RTL).
export function SideNav() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="ניווט ראשי"
      className="hidden w-56 shrink-0 flex-col gap-1 border-e border-border bg-card p-3 md:flex"
    >
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            isActive(href) ? "bg-primary/10 text-primary" : "text-muted hover:bg-background hover:text-foreground"
          }`}
        >
          <Icon size={18} aria-hidden="true" />
          {label}
        </Link>
      ))}
      <Link
        href="/accessibility"
        className="mt-auto px-3 py-2 text-sm text-muted underline underline-offset-2 hover:text-foreground"
      >
        הצהרת נגישות
      </Link>
    </nav>
  );
}

// Mobile: a tab bar fixed to the bottom of the screen.
export function BottomNav() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="ניווט ראשי"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={`flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-xs font-medium ${
            isActive(href) ? "text-primary" : "text-muted"
          }`}
        >
          <Icon size={22} aria-hidden="true" />
          {label === "שאל את DocMind" ? "שאל" : label}
        </Link>
      ))}
    </nav>
  );
}
