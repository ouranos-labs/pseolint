import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetEnvCache, env } from "@/lib/env";

const MINIMAL: Record<string, string> = {
  DATABASE_URL: "postgresql://user:pass@host/db",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "x".repeat(32),
  RESEND_API_KEY: "re_testkey",
  RESEND_FROM: "hello@example.com",
  INNGEST_EVENT_KEY: "evt",
  INNGEST_SIGNING_KEY: "sig",
  R2_ACCOUNT_ID: "acc",
  R2_ACCESS_KEY_ID: "akid",
  R2_SECRET_ACCESS_KEY: "sec",
  R2_BUCKET: "reports",
  POLAR_ACCESS_TOKEN: "pol",
  POLAR_WEBHOOK_SECRET: "whsec",
  POLAR_MONTHLY_PRODUCT_ID: "prod_m",
  POLAR_YEARLY_PRODUCT_ID: "prod_y",
  TURNSTILE_SECRET_KEY: "ts_secret",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "ts_site",
  IP_HASH_SALT: "y".repeat(16),
};

function setEnv(extra: Record<string, string | undefined> = {}): void {
  for (const k of Object.keys(MINIMAL)) delete process.env[k];
  for (const [k, v] of Object.entries({ ...MINIMAL, ...extra })) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  __resetEnvCache();
}

afterEach(() => __resetEnvCache());

describe("env()", () => {
  it("returns parsed env with minimal valid inputs", () => {
    setEnv();
    const e = env();
    expect(e.DATABASE_URL).toContain("postgresql://");
    expect(e.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it("throws on missing required vars", () => {
    setEnv({ DATABASE_URL: undefined });
    expect(() => env()).toThrow(/DATABASE_URL/);
  });

  it("throws on short secret", () => {
    setEnv({ BETTER_AUTH_SECRET: "short" });
    expect(() => env()).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("caches the parse result", () => {
    setEnv();
    const a = env();
    const b = env();
    expect(a).toBe(b);
  });
});

// robots.txt, the sitemap and other force-static routes are rendered during the
// image build, where BETTER_AUTH_URL is unset. They shipped example.com links.
describe("static routes built without BETTER_AUTH_URL", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function buildWith(siteUrl: string | undefined) {
    vi.resetModules();
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.stubEnv("BETTER_AUTH_URL", undefined);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
    const [{ default: robots }, { env: freshEnv }] = await Promise.all([
      import("@/app/robots"),
      import("@/lib/env"),
    ]);
    return { sitemap: robots().sitemap, base: freshEnv().BETTER_AUTH_URL };
  }

  it("use the public site URL the build was given", async () => {
    expect(await buildWith("https://site.example")).toEqual({
      sitemap: "https://site.example/sitemap.xml",
      base: "https://site.example",
    });
  });

  it("still build when no site URL is given", async () => {
    expect((await buildWith("")).base).toBe("https://example.com");
  });
});
