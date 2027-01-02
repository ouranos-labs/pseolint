import { expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import config from "../../next.config";

// Every published engine version sends a User-Agent linking to /bot, so site
// owners who look up the crawler must land on the page that explains it.
it("sends /bot to the crawler and opt-out page", async () => {
  const hit = (await config.redirects!()).find((r) => r.source === "/bot");
  expect(hit?.destination).toBe("/abuse");
  expect(existsSync(path.resolve(__dirname, "../../src/app/abuse/page.tsx"))).toBe(true);
});
