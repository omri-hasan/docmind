// Site-wide details shown to users.

// The production address, for share previews, robots.txt and the sitemap.
export const SITE_URL = "https://docmind-sooty.vercel.app";
export const SITE_DESCRIPTION =
  "מארגן מסמכים אישיים בעברית: מעלים חוזה, פוליסה או קבלה, ו-DocMind קורא, מסכם, עונה על שאלות עם מקור ומזכיר לפני שמשהו פג תוקף. המסמכים נשמרים מוצפנים.";

// Accessibility coordinator, required in the accessibility statement by the
// Equal Rights for Persons with Disabilities regulations (2013).
export const ACCESSIBILITY_CONTACT: {
  name: string;
  email: string;
  phone?: string;
} | null = {
  name: "עומרי חסן",
  email: "omrihasan215@gmail.com",
};

// Update whenever the statement or the accessibility of the site changes.
export const ACCESSIBILITY_STATEMENT_UPDATED = "16.12.2026";
