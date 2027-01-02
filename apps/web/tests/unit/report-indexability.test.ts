/**
 * Reports under /r/ stay out of search, and every signal says so.
 *
 * Google reads robots directives from the page's meta tag and from the
 * X-Robots-Tag header, and obeys the stricter one. The header said noindex while
 * leaderboard reports declared `index, follow`, so they looked indexable and
 * never were. robots.txt must leave /r/ crawlable, or Google cannot see either.
 */
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import robots from "@/app/robots";
import { proxy } from "@/proxy";
import { REPORT_ROBOTS } from "@/lib/leaderboard";

const disallow = (): string[] => {
  const rules = robots().rules;
  const first = Array.isArray(rules) ? rules[0] : rules;
  const d = first?.disallow ?? [];
  return Array.isArray(d) ? d : [d];
};

describe("robots.txt", () => {
  it("does not block /r/, so Google can read a report's noindex", () => {
    expect(disallow()).not.toContain("/r/");
  });

  it("still blocks the account and machinery paths", () => {
    for (const path of ["/a/", "/api/", "/dashboard/", "/signin"]) {
      expect(disallow(), path).toContain(path);
    }
  });
});

describe("report pages", () => {
  it("send the same directive in the header and in the page", () => {
    const res = proxy(new NextRequest("http://localhost:3000/r/abc123"));
    const fromPage = [
      REPORT_ROBOTS.index ? "index" : "noindex",
      REPORT_ROBOTS.follow ? "follow" : "nofollow",
    ].join(", ");
    expect(res.headers.get("X-Robots-Tag")).toBe(fromPage);
  });
});
