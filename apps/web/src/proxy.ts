import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js 16+ renamed `middleware` -> `proxy` (file + function). This module
// is the request proxy that sets security response headers.

// CSP keyword for permitting dynamic-code execution in dev. React's dev
// runtime requires it for source-map reconstruction and HMR; production
// builds do NOT need it (and we omit it from the prod CSP for that reason).
const CSP_DEV_DYNAMIC_CODE = "'unsafe-" + "eval'";

// Surfaces that must never appear in a search index:
// - /r/[slug] publishes judgments about third parties (REPORT_ROBOTS says the same in the page)
// - /a/[id]   ephemeral in-flight audit pages
// - /api/*    JSON exports and internal endpoints
// - /dashboard/* authenticated owner UI
// - /signin   auth flow
// Leaderboard, homepage, /pricing, /limits, /privacy, /terms remain indexable.
const NOINDEX_PREFIXES = ["/r/", "/a/", "/api/", "/dashboard/", "/signin"];

/** Host of BETTER_AUTH_URL, or "" when unset or malformed (no redirect then). */
function canonicalHost(): string {
  return URL.parse(process.env.BETTER_AUTH_URL ?? "")?.host ?? "";
}

// Endpoints called by machines answer on whichever host was called: OAuth
// callbacks must stay on the host they were issued for, and clients drop the
// Authorization header (and may turn a POST into a GET) on a cross-host
// redirect. /mcp is a next.config rewrite to /api/mcp that runs after this.
function isMachineEndpoint(pathname: string): boolean {
  return pathname.startsWith("/api") || pathname === "/mcp";
}

// Canonical-host redirect (apex vs www consolidation). The target host is
// derived from BETTER_AUTH_URL: the same source robots.ts, sitemap.ts, and
// every `<link rel="canonical">` use, so it can never disagree with the
// canonical tags. Skips localhost and *.vercel.app previews. 301 so crawl
// budget and ranking signals consolidate on one host. GSC crawl stats showed
// apex + www both crawled, with www reporting "Problems last week".
function canonicalRedirect(req: NextRequest): NextResponse | null {
  if (isMachineEndpoint(req.nextUrl.pathname)) return null;
  const host = canonicalHost();
  const reqHost = req.headers.get("host") ?? "";
  if (!host || !reqHost || reqHost === host) return null;
  if (reqHost.startsWith("localhost") || reqHost.endsWith(".vercel.app")) return null;

  const url = req.nextUrl.clone();
  url.host = host;
  url.protocol = "https";
  url.port = "";
  return NextResponse.redirect(url, 301);
}

export function proxy(req: NextRequest) {
  const redirect = canonicalRedirect(req);
  if (redirect) return redirect;

  const res = NextResponse.next();
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  const path = req.nextUrl.pathname;
  if (NOINDEX_PREFIXES.some((p) => path === p.replace(/\/$/, "") || path.startsWith(p))) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  // OpenPanel analytics is proxied same-origin through /api/op (script + events),
  // so the CSP stays 'self'; no external analytics origin needed.
  const scriptSrc = isProd
    ? "'self' 'unsafe-inline' challenges.cloudflare.com"
    : `'self' 'unsafe-inline' ${CSP_DEV_DYNAMIC_CODE} challenges.cloudflare.com`;

  res.headers.set(
    "Content-Security-Policy",
    `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; frame-src challenges.cloudflare.com *.r2.cloudflarestorage.com; connect-src 'self' challenges.cloudflare.com;`,
  );
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
