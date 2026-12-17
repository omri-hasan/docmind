"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BellRing, FolderOpen, MessageCircle, Settings, Upload, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; shortLabel: string; icon: LucideIcon };

const ITEMS: Item[] = [
  { href: "/library", label: "המסמכים שלי", shortLabel: "המסמכים שלי", icon: FolderOpen },
  { href: "/upload", label: "העלאה", shortLabel: "העלאה", icon: Upload },
  { href: "/ask", label: "שאל את DocMind", shortLabel: "שאל", icon: MessageCircle },
  { href: "/reminders", label: "תזכורות", shortLabel: "תזכורות", icon: BellRing },
  { href: "/settings", label: "הגדרות", shortLabel: "הגדרות", icon: Settings },
];

type Variant = "side" | "bottom";

function isActive(pathname: string, href: string) {
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    // A single document belongs to the library section.
    (href === "/library" && pathname.startsWith("/documents/"))
  );
}

function NavLink({ item, variant, active }: { item: Item; variant: Variant; active: boolean }) {
  const { href, label, shortLabel, icon: Icon } = item;
  const className =
    variant === "side"
      ? `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          active
            ? "bg-accent font-semibold text-accent-foreground"
            : "text-muted hover:bg-background hover:text-foreground"
        }`
      : `flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 py-2 text-xs ${
          active ? "border-primary font-semibold text-foreground" : "border-transparent font-medium text-muted"
        }`;
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={className}>
      <Icon size={variant === "side" ? 18 : 22} aria-hidden="true" />
      {variant === "side" ? label : shortLabel}
    </Link>
  );
}

// Reading the URL (usePathname) needs its own Suspense boundary; the fallback
// is the same link without the "current page" highlight, so the nav itself
// always renders immediately.
function ActiveNavLink({ item, variant }: { item: Item; variant: Variant }) {
  const pathname = usePathname();
  return <NavLink item={item} variant={variant} active={isActive(pathname, item.href)} />;
}

function NavItems({ variant }: { variant: Variant }) {
  return ITEMS.map((item) => (
    <Suspense key={item.href} fallback={<NavLink item={item} variant={variant} active={false} />}>
      <ActiveNavLink item={item} variant={variant} />
    </Suspense>
  ));
}

// Desktop: a column on the right side (start side in RTL).
export function SideNav() {
  return (
    <nav
      aria-label="ניווט ראשי"
      className="hidden w-56 shrink-0 flex-col gap-1 border-e border-dashed border-stone-300 p-3 md:flex"
    >
      <NavItems variant="side" />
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
  return (
    <nav
      aria-label="ניווט ראשי"
      data-bottom-nav
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <NavItems variant="bottom" />
    </nav>
  );
}
