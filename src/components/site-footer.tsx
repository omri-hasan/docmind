import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="flex justify-center gap-4 p-4 text-sm text-muted">
      <Link href="/accessibility" className="underline underline-offset-2 hover:text-foreground">
        הצהרת נגישות
      </Link>
      <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
        פרטיות ואבטחה
      </Link>
    </footer>
  );
}
