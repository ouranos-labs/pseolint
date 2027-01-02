import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

// Generate at build time and serve from the CDN: never a cold-starting
// serverless function. GSC crawl stats showed "robots.txt not available" 2.69%
// of the time, which makes Googlebot throttle crawling; a static asset is
// always a fast 200. Content depends only on the build-time canonical host.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const base = env().BETTER_AUTH_URL.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: [
          // "/r/" is deliberately NOT blocked. robots.txt prevents crawling, not
          // indexing: Google has to fetch a report to see its noindex, and a
          // blocked one could still be listed URL-only from an external link.
          // Privacy comes from the page: a private report 404s for anyone who
          // is not the owner. See tests/unit/report-indexability.test.ts.
          "/a/",
          "/api/",
          "/dashboard/",
          "/signin",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    // No `host:` directive: Google does not support it (our own
    // tech/robots-txt-limits rule flags it). Canonical URLs handle host
    // preference. Yandex is the only notable consumer.
  };
}
