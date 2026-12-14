import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "DocMind: המסמכים שלך, מסודרים",
  description: "ארגון מסמכים אישיים עם בינה מלאכותית: סיווג, חילוץ פרטים, חיפוש ושאלות.",
  applicationName: "DocMind",
  // iOS: open from the home screen as an app, with the app's name under the icon.
  appleWebApp: { capable: true, title: "DocMind", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Content may extend under the iPhone notch; the bottom nav already pads for it.
  viewportFit: "cover",
  themeColor: "#f6f2ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* First stop for keyboard users: jump past the header and navigation. */}
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:start-2"
        >
          דילוג לתוכן הראשי
        </a>
        {children}
      </body>
    </html>
  );
}
