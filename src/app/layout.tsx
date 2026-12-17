import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import { AccessibilityMenu } from "@/components/accessibility-menu";
import { A11Y_KEY } from "@/lib/a11y";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

const A11Y_SCRIPT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(A11Y_KEY)})||"{}"),c=document.documentElement.classList;if(p.size)c.add("a11y-size-"+p.size);if(p.contrast)c.add("a11y-contrast");if(p.links)c.add("a11y-links");if(p.font)c.add("a11y-font");if(p.motion)c.add("a11y-motion")}catch(e){}`;

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "DocMind: המסמכים שלך, מסודרים",
  description: SITE_DESCRIPTION,
  // Link previews in WhatsApp and social apps. The image is src/app/opengraph-image.tsx.
  openGraph: {
    type: "website",
    locale: "he_IL",
    siteName: "DocMind",
    url: "/",
    title: "DocMind: המסמכים שלך, מסודרים",
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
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
    // suppressHydrationWarning: the script below may add accessibility classes to <html> before React loads.
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Applies the saved accessibility choices before the first paint (see accessibility-menu.tsx). */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* First stop for keyboard users: jump past the header and navigation. */}
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:start-2"
        >
          דילוג לתוכן הראשי
        </a>
        {children}
        <AccessibilityMenu />
      </body>
    </html>
  );
}
