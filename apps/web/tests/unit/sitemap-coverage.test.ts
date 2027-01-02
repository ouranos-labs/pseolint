import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import sitemap from "@/app/sitemap";

const APP_DIR = resolve(__dirname, "../../src/app");

// Signed-in, per-audit and machinery pages: never meant for search.
const NOT_FOR_SEARCH = /^\/(admin|dashboard|signin|a|r|m|o)(\/|$)/;

/** Every public page with a fixed URL, read from the app router's own files. */
const staticPages = readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
  .map((file) => `/${file.replaceAll("\\", "/")}`)
  .filter((file) => file.endsWith("/page.tsx") && !file.includes("["))
  .map((file) => file.slice(0, -"/page.tsx".length) || "/")
  .filter((path) => !NOT_FOR_SEARCH.test(path));

// Seven linked pages were missing here, which our own daily audit reported as
// tech/sitemap-completeness. The list is hand-written, so check it.
describe("sitemap page coverage", () => {
  const listed = new Set(sitemap().map((entry) => new URL(entry.url).pathname));

  it("finds the static pages", () => {
    expect(staticPages.length).toBeGreaterThan(25);
  });

  it.each(staticPages)("lists %s", (path) => {
    expect(listed).toContain(path);
  });
});
