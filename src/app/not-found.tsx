import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export default function NotFound() {
  return (
    <>
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-5xl font-bold text-primary" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold">אופס, אין פה כלום</h1>
        <p className="mt-2 text-muted">
          או שהקישור שבור, או שהמסמך כבר נמחק. קורה גם לטובים ביותר.
        </p>
        <Link
          href="/library"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90"
        >
          יאללה, חזרה למסמכים
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
