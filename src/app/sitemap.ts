import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The public pages.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy", "/accessibility", "/login"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
