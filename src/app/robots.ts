import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Search engines may index the public pages only; the app itself needs a sign-in.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/library", "/upload", "/ask", "/reminders", "/settings", "/documents", "/admin", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
