import Link from "next/link";
import { Logo } from "./logo";
import { SiteFooter } from "./site-footer";

// Centered layout for the signed-out screens (login, forgot/reset password).
export function AuthShell({
  title,
  srOnlyTitle,
  children,
}: {
  title: string;
  srOnlyTitle?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center gap-6 bg-gradient-to-b from-accent/70 to-background p-4"
      >
        <Link href="/">
          <Logo size="lg" />
        </Link>
        <h1 className={srOnlyTitle ? "sr-only" : "text-xl font-bold"}>{title}</h1>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
