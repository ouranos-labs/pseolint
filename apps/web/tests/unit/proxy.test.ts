import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const OLD = "old.example";
const NEW = "new.example";

function call(host: string, path: string, method = "GET") {
  const res = proxy(new NextRequest(`https://${host}${path}`, { method, headers: { host } }));
  return { status: res.status, location: res.headers.get("location") };
}

describe("proxy canonical-host redirect", () => {
  beforeEach(() => vi.stubEnv("BETTER_AUTH_URL", `https://${NEW}`));
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ["/rules/thin-content?x=1"],
    ["/?prefill=https%3A%2F%2Fa.com&from=serp"],
    // A page that merely starts with "/mcp" is not the endpoint.
    ["/mcp-server"],
  ])("sends %s to the canonical host with path and query intact", (path) => {
    expect(call(OLD, path)).toEqual({ status: 301, location: `https://${NEW}${path}` });
  });

  // A cross-host redirect makes clients drop the Authorization header and can
  // turn a POST into a GET, so machine endpoints answer on the host they were
  // called on.
  it.each([
    ["POST", "/mcp"],
    ["GET", "/mcp"],
    ["POST", "/api/audits/upload"],
    ["GET", "/api/badge/a.com"],
  ])("serves %s %s on a non-canonical host", (method, path) => {
    expect(call(OLD, path, method)).toEqual({ status: 200, location: null });
  });

  it.each([NEW, "localhost:3000", "branch-x.vercel.app"])("serves pages on %s", (host) => {
    expect(call(host, "/mcp-server")).toEqual({ status: 200, location: null });
  });

  it.each(["", "not a url"])("serves pages when BETTER_AUTH_URL is %j", (value) => {
    vi.stubEnv("BETTER_AUTH_URL", value);
    expect(call(OLD, "/pricing")).toEqual({ status: 200, location: null });
  });
});
