import Link from "next/link";
import {
  BellRing,
  CalendarClock,
  FileText,
  LockKeyhole,
  MessageCircle,
  ScanText,
  Search,
  ShieldCheck,
  Tags,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

// Public landing page, in the style of the Mainline template (warm paper
// background, floating navbar, large headings, dashed dividers).
// Signed-in users are sent to /library by the proxy.
export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-accent/70 via-background to-background">
      <header className="sticky top-3 z-20 px-4 pt-3">
        <nav
          aria-label="ניווט באתר"
          className="mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-full border border-border bg-card/90 py-2 ps-5 pe-2 shadow-sm backdrop-blur"
        >
          <Link href="/" aria-label="DocMind, דף הבית" className="shrink-0">
            <Logo />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href="#how"
              className="hidden min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted hover:text-foreground sm:inline-flex"
            >
              איך זה עובד
            </a>
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center rounded-full px-2 text-sm font-medium text-muted hover:text-foreground sm:px-3"
            >
              פרטיות
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              התחברות
            </Link>
          </div>
        </nav>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-4 pt-16 pb-10 sm:pt-24">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
            כל המסמכים שלך,
            <br />
            מסודרים ומובנים.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-2xl sm:leading-snug">
            מעלים חוזה, פוליסה, קבלה או תלוש. DocMind קורא, מסווג, מחלץ את הפרטים החשובים ומזכיר לך
            לפני שמשהו פג תוקף.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-sm hover:opacity-90"
            >
              מתחילים בחינם
            </Link>
            <a
              href="#how"
              className="inline-flex min-h-12 items-center rounded-xl border border-stone-400 bg-accent px-6 font-semibold text-accent-foreground hover:bg-[#e5d8bf]"
            >
              איך זה עובד
            </a>
          </div>

          <ul className="mt-14 grid gap-6 border-t border-dashed border-stone-300 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <HeroPoint icon={ScanText} title="קורא ומסווג" text="קטגוריה, תגיות וסיכום קצר לכל מסמך." />
            <HeroPoint icon={Search} title="מוצא כל פרט" text="חיפוש בטקסט, בתאריכים ובמספרי פוליסה." />
            <HeroPoint icon={MessageCircle} title="עונה על שאלות" text="עם הפניה למסמך שממנו הגיעה התשובה." />
            <HeroPoint icon={LockKeyhole} title="מוצפן אצלך" text="המסמכים נשמרים מוצפנים, במפתח שרק לך יש." />
          </ul>
        </section>

        {/* Product preview */}
        <section aria-labelledby="preview-title" className="mx-auto max-w-5xl px-4 pb-20">
          <h2 id="preview-title" className="sr-only">
            איך נראה מסך המסמכים
          </h2>
          <LibraryPreview />
        </section>

        {/* How it works */}
        <section id="how" aria-labelledby="how-title" className="scroll-mt-24 border-y border-dashed border-stone-300 bg-card/60">
          <div className="mx-auto max-w-5xl px-4 py-20">
            <p className="font-mono text-xs tracking-[0.2em] text-muted">מעלים · מאשרים · שוכחים מזה</p>
            <h2 id="how-title" className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
              הניירת של החיים, בלי כאב ראש
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-muted">
              שלושה צעדים, ומהרגע הזה כל מסמך נמצא במקום אחד, מסודר, וזמין לשאלות.
            </p>

            <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
              <Step n="1" title="מעלים" text="PDF או צילום מהטלפון. הקובץ מוצפן עוד לפני שהוא יוצא מהמכשיר." />
              <Step n="2" title="DocMind קורא" text="מזהה את סוג המסמך, מחלץ תאריכים, סכומים ומספרים, וכותב סיכום." />
              <Step n="3" title="מאשרים" text="עוברים על הפרטים, מתקנים אם צריך, ומוסיפים תגיות משלכם." />
            </ol>
          </div>
        </section>

        {/* Two features side by side */}
        <section aria-labelledby="features-title" className="mx-auto max-w-5xl px-4 py-20">
          <h2 id="features-title" className="sr-only">
            מה עוד DocMind עושה
          </h2>
          <div className="grid gap-10 md:grid-cols-2 md:gap-0 md:divide-x md:divide-x-reverse md:divide-dashed md:divide-stone-300">
            <div className="md:pe-10">
              <h3 className="text-xl font-bold">
                שואלים. <span className="text-muted">ומקבלים תשובה עם מקור.</span>
              </h3>
              <ChatPreview />
            </div>
            <div className="md:ps-10">
              <h3 className="text-xl font-bold">
                תזכורות. <span className="text-muted">לפני שמשהו פג תוקף.</span>
              </h3>
              <RemindersPreview />
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section aria-labelledby="privacy-title" className="px-4 pb-20">
          <div className="mx-auto max-w-5xl rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12">
            <ShieldCheck size={36} aria-hidden="true" className="text-highlight" />
            <h2 id="privacy-title" className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              מוצפן אצלך. גם אנחנו לא יכולים לקרוא את מה שנשמר.
            </h2>
            <ul className="mt-6 grid gap-3 text-stone-300 sm:grid-cols-2">
              <li>המסמכים מוצפנים בדפדפן שלך, לפני שהם נשמרים.</li>
              <li>המפתח נשאר אצלך. למנהלי המערכת אין אליו גישה.</li>
              <li>
                כשמבקשים ניתוח או שואלים שאלה, התוכן עובר לרגע דרך השרת ל-AI, ולא נשמר שם.
              </li>
              <li>מוחקים את החשבון, וכל המידע נמחק איתו.</li>
            </ul>
            <Link
              href="/privacy"
              className="mt-8 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              איך זה עובד בדיוק
            </Link>
          </div>
        </section>

        {/* Final call to action */}
        <section aria-labelledby="cta-title" className="mx-auto max-w-5xl px-4 pb-24 text-center">
          <h2 id="cta-title" className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            יאללה, עושים סדר.
          </h2>
          <p className="mt-4 text-lg text-muted">חינם. בלי כרטיס אשראי. אפשר להתקין גם על הטלפון.</p>
          <Link
            href="/login"
            className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-primary px-8 font-semibold text-primary-foreground shadow-sm hover:opacity-90"
          >
            מתחילים בחינם
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function HeroPoint({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{text}</p>
      </div>
    </li>
  );
}

function Step({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <li className="bg-card p-6">
      <span aria-hidden="true" className="font-mono text-sm text-muted">
        0{n}
      </span>
      <h3 className="mt-2 text-lg font-bold">{title}</h3>
      <p className="mt-1 text-muted">{text}</p>
    </li>
  );
}

// Illustrations built from markup, with made-up sample documents. Hidden from
// screen readers; each section has a real heading that says what it shows.
function LibraryPreview() {
  const docs = [
    { title: "חוזה שכירות, רחוב הרצל", category: "דיור", date: "עד 31.03.2027" },
    { title: "ביטוח רכב 2027", category: "ביטוח", date: "חידוש 15.01.2027" },
    { title: "תלוש שכר, נובמבר", category: "עבודה", date: "11.2026" },
  ];
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_20px_60px_-30px_rgba(28,25,23,0.35)]"
    >
      <div className="flex items-center gap-6 border-b border-border px-5 py-3 text-sm">
        <span className="size-5 rounded-full bg-primary" />
        <span className="font-semibold">המסמכים שלי</span>
        <span className="hidden text-muted sm:inline">העלאה</span>
        <span className="hidden text-muted sm:inline">שאל</span>
        <span className="hidden text-muted sm:inline">תזכורות</span>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-muted">
          <Search size={16} />
          חיפוש: &quot;ביטוח&quot;
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {docs.map((d) => (
            <div key={d.title} className="rounded-xl border border-border p-4">
              <FileText size={22} />
              <p className="mt-3 font-semibold">{d.title}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-accent px-2.5 py-0.5 font-medium">{d.category}</span>
                <span className="inline-flex items-center gap-1 text-muted">
                  <CalendarClock size={13} />
                  {d.date}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted">
          <Tags size={14} />
          תגיות: רכב · דירה · חשוב
        </div>
      </div>
    </div>
  );
}

function ChatPreview() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-3 rounded-2xl border border-border bg-card p-5 text-sm">
      <p className="ms-auto w-fit max-w-[85%] rounded-2xl bg-accent px-4 py-2">מתי נגמר חוזה השכירות?</p>
      <div className="max-w-[90%] rounded-2xl border border-border px-4 py-3">
        <p>
          החוזה מסתיים ב-31 במרץ 2027 <span className="font-mono text-xs text-muted">[1]</span>
        </p>
        <p className="mt-2 border-t border-dashed border-stone-300 pt-2 text-xs text-muted">
          [1] חוזה שכירות, רחוב הרצל: &quot;תקופת השכירות תסתיים ביום 31.03.2027&quot;
        </p>
      </div>
    </div>
  );
}

function RemindersPreview() {
  return (
    <ul aria-hidden="true" className="mt-6 space-y-3 text-sm">
      <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <BellRing size={20} className="shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">חידוש ביטוח רכב</p>
          <p className="text-muted">בעוד 7 ימים</p>
        </div>
        <span className="size-2.5 rounded-full bg-highlight" />
      </li>
      <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <BellRing size={20} className="shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">סוף אחריות, מכונת כביסה</p>
          <p className="text-muted">בעוד חודש</p>
        </div>
      </li>
    </ul>
  );
}
