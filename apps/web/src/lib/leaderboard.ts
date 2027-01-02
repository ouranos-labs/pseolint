/**
 * Single source of truth for leaderboard eligibility and the robots directive of
 * /r/[slug] report pages. Imported by run-audit (retention), the leaderboard
 * query (gating + ordering), and r/[slug] generateMetadata (robots directive).
 *
 * Eligibility = "may a clean, public audit be NAMED publicly?".
 * Spec: docs/superpowers/specs/2026-06-04-leaderboard-clean-corpus-design.md §0–§3.
 */

/** Risk strictly below this is leaderboard-eligible (A/B bands). Tunable. */
export const LEADERBOARD_RISK_MAX = 40;

/** Too-small samples produce volatile rankings; exclude below this. */
export const LEADERBOARD_MIN_PAGES = 5;

/**
 * Far-future expiry sentinel. JS max date (year 275760) does NOT round-trip
 * through Postgres timestamptz, so we use this value (already used for Pro
 * audits in api/audits/route.ts).
 */
export const PERMANENT_EXPIRES_AT = "9999-12-31T23:59:59.999Z";

export interface EligibilityInput {
  isPublic: boolean;
  status: string;
  host: string | null;
  pageCount: number | null;
  risk: number | null;
}

/** True when a completed audit is clean + public enough to be listed. */
export function isLeaderboardEligible(a: EligibilityInput): boolean {
  return (
    a.isPublic &&
    a.status === "completed" &&
    a.host !== null &&
    a.host.length > 0 &&
    a.pageCount !== null &&
    a.pageCount >= LEADERBOARD_MIN_PAGES &&
    a.risk !== null &&
    a.risk < LEADERBOARD_RISK_MAX
  );
}

/**
 * Robots directive for every /r/ page. Must say the same as the X-Robots-Tag
 * header that proxy.ts sends for /r/: when the two disagree Google obeys the
 * stricter one, and our own daily audit reports tech/meta-robots-conflict.
 */
export const REPORT_ROBOTS = { index: false, follow: false } as const;

/**
 * Median of a list of numbers. Returns null for an empty list. Used for the
 * seed-stats aggregate ("median score X"). Pure; does not mutate the input.
 */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
