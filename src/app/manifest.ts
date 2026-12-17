import type { MetadataRoute } from "next";

// Lets the app be installed to the home screen (Android, desktop Chrome/Edge,
// and iOS via "Add to Home Screen"). No service worker and no offline cache on
// purpose: documents stay encrypted on the server and are never cached on disk.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DocMind: המסמכים שלך, מסודרים",
    short_name: "DocMind",
    description: "ארגון מסמכים אישיים עם בינה מלאכותית: סיווג, חילוץ פרטים, חיפוש ושאלות.",
    lang: "he",
    dir: "rtl",
    start_url: "/library",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f2ea",
    // Same as the theme-color meta in layout.tsx, so the status bar matches the site.
    theme_color: "#f6f2ea",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "העלאת מסמך", short_name: "העלאה", url: "/upload" },
      { name: "שאל את DocMind", short_name: "שאל", url: "/ask" },
      { name: "תזכורות", url: "/reminders" },
    ],
  };
}
