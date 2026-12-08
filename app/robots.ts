import type { MetadataRoute } from "next";
import { siteInfo } from "../lib/site-info";

// Tells search engines what they may read. Private pages are kept out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/admin", "/auth", "/login", "/supabase-test"],
    },
    sitemap: `${siteInfo.url}/sitemap.xml`,
  };
}
