import Link from "next/link";
import { LockKeyhole, MessageCircle, ScanText, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

// Public landing page. Signed-in users are sent to /library by the proxy.
export default function Home() {
  return (
    <>
      <header className="flex h-14 items-center justify-between px-4 sm:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-medium text-primary">
          התחברות
        </Link>
      </header>

      <main
        id="main"
        className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 text-center"
      >
        <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
          כל המסמכים שלך,
          <br />
          <span className="text-primary">מסודרים ומובנים</span>
        </h1>
        <p className="mt-5 text-lg text-muted">
          מעלים חוזה, פוליסה, קבלה או תלוש. DocMind קורא, מסווג, מחלץ את הפרטים החשובים ומזכיר לך
          לפני שמשהו פג תוקף.
        </p>
        <Link
          href="/login"
          className="mt-8 rounded-xl bg-primary px-8 py-3.5 text-lg font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
        >
          מתחילים בחינם
        </Link>

        <ul className="mt-14 grid w-full gap-4 text-start sm:grid-cols-3">
          <Feature
            icon={ScanText}
            title="קורא ומסווג"
            text="סיכום, קטגוריה ושדות כמו תאריכים, סכומים ומספרי פוליסה."
          />
          <Feature
            icon={MessageCircle}
            title="עונה על שאלות"
            text='"מתי נגמר החוזה?" עם הפניה למסמך שממנו הגיעה התשובה.'
          />
          <Feature
            icon={LockKeyhole}
            title="מוצפן אצלך"
            text="המסמכים מוצפנים במכשיר שלך. אף אחד אחר לא יכול לקרוא אותם."
          />
        </ul>
      </main>
      <SiteFooter />
    </>
  );
}

function Feature({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <li className="rounded-2xl border border-border bg-card p-5">
      <Icon size={24} className="text-primary" aria-hidden="true" />
      <h2 className="mt-3 font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </li>
  );
}
