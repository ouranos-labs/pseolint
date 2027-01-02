# @pseolint/action

## 0.8.1

### Patch Changes

- Updated dependencies [d74814a]
- Updated dependencies [00705b7]
  - @pseolint/core@0.9.0

## 0.8.0

### Minor Changes

- Make the action publishable to the GitHub Actions Marketplace.

  Marketplace lists only a root-level metadata file: "Each repository must contain
  a single action metadata file (`action.yml` or `action.yaml`) at the root", and
  sub-folder metadata files "will not be automatically listed in the marketplace".
  `packages/action/action.yml` is a sub-folder file, so however correct it was,
  Marketplace would never index it.

  Adds `/action.yml` as the marketplace-facing copy. Same action; only `runs.main`
  differs, because that path is relative to whichever root the file is published
  at: the repo root here, the package root for the `action-v1` orphan branch the
  release workflow publishes. Consumers can now use `ouranos-labs/pseolint@<tag>`,
  the form Marketplace lists, rather than the subdirectory-plus-branch ref.

  `tests/action-metadata-parity.test.ts` pins the two copies together (identical
  apart from `runs.main`, each pointing at the bundle relative to its own root, a
  Node runtime GitHub still supports, and the committed bundle present). This
  package previously had no tests at all, which `--passWithNoTests` hid.

  Also adds `branding`, and documents the release ordering in the package README:
  the action runs straight from the committed bundle with no build step at
  consumer runtime, so `dist/` must be rebuilt and committed BEFORE tagging or the
  tag ships a stale action.

## 0.7.6

### Patch Changes

- Updated dependencies [856c9f2]
- Updated dependencies [1aed975]
- Updated dependencies [856c9f2]
- Updated dependencies [856c9f2]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [1aed975]
- Updated dependencies [28f717a]
- Updated dependencies [1aed975]
  - @pseolint/core@0.8.0

## 0.7.5

### Patch Changes

- Updated dependencies [0966c22]
- Updated dependencies [6231a7e]
  - @pseolint/core@0.7.5

## 0.7.4

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.7.4

## 0.7.3

### Patch Changes

- 3361782: v0.7.3: render-aware checks, AI content-effort, and bring-your-own inputs.

  Verdict moderators never change the raw `risk` number, so CI gates keyed off `--ci-threshold` stay stable.

  - **Bring-your-own authority.** New `--authority-score <0-100>` CLI flag and `authorityScore` config key, alongside the existing MCP `authorityScore` param and a per-domain setting in the Pro web dashboard. `>= 80` shifts the verdict one tier lenient, `<= 30` one tier stricter. The engine stays authority-blind by design.
  - **AI content-effort signal.** New `--content-effort` (+ `--content-effort-model`) CLI flag, `AuditOptions.contentEffort`, and an optional MCP `contentEffort` param. An LLM judges a 0-100 content originality/effort score from sampled page text (≤10 pages, content-hash cached) that moderates the verdict ±1 tier. Opt-in, needs `ANTHROPIC_API_KEY`, no-ops safely without one (~$0.003/page on claude-sonnet-4-6). Resolved score is written to `summary.contentEffort.score`. Runs automatically for Pro audits in the web app.
  - **Render-aware crawl checks.** `--render` (Playwright, Node-only) now feeds two render-diff rules: `tech/csr-bailout` flags pages whose substantive content/interactivity exists only after client-side JS (invisible to crawlers + the first indexing pass), and `tech/soft-404` probes one synthetic nonexistent URL per template cluster (an HTTP 200 means the directory will index unbounded junk). Both no-op without `--render` / outside programmatic directories.
  - **MCP rule knowledge as resources.** The MCP server now exposes the pSEO rule catalog as resources (`pseolint://rules` index + `pseolint://rules/<ruleId>` per-rule Markdown) so assistants can explain findings without guessing. The open knowledge bundle is also served at `/okf` and linked from `llms.txt`.

- Updated dependencies [3361782]
  - @pseolint/core@0.7.3

## 0.7.2

### Patch Changes

- cc24997: fix(core): schema/consistency no longer false-positives on pages with multiple
  JSON-LD blocks.

  The v0.7.1 per-cluster rewrite compared the UNION of @types across a cluster, so
  a template where every page legitimately emits several blocks (e.g. TechArticle +
  FAQPage + Organization) read as "mixed types" and fired on every cluster (6 FPs
  on pseolint.dev's own audit). Now it compares each page's @type SET signature and
  fires only when pages in the same template cluster genuinely disagree.

- 3c9cb0d: fix(core): v0.7.2 rule-design batch: graded thresholds + presence-quality.

  Follow-up to the v0.7.1 FP-elimination batch, addressing the two deferred root
  causes (C: binary/absolute thresholds, D: presence-not-quality). Verified
  against the 24-fixture calibration corpus: zero new false positives vs the prior
  metrics, and the crawl-size verdict flips are gone.

  C: binary-threshold redesigns:

  - spam/boilerplate-ratio: continuous document-frequency weighting replaces the
    floor(N\*0.8)+1 skeleton cliff; 2-band severity. Verdict no longer flips when
    one more sibling page is crawled.
  - spam/template-diversity: log-bucketed coarsening of the structureSignature so
    single-template sites with minor chrome variation are no longer read as
    diverse (the exact-count signature shared with near-duplicate/doorway-pattern
    is untouched); confidence band.
  - content/value-add: continuous categoriesPresent/4 E-E-A-T sub-score replacing
    the 3-step hard-threshold value; 2-band severity (drops "critical").
  - content/wikipedia-paraphrase: min-length guard + threshold 0.40→0.55 above the
    legal/medical topic-overlap baseline; advisory language, stays low-confidence.

  D: presence-quality (validate the value, not just its presence):

  - schema/required-fields: empty arrays / whitespace / nameless author objects
    count as missing.
  - schema/json-ld-valid: @type accepts string OR all-string array
    (["Article","NewsArticle"] no longer false-positives).
  - tech/og-completeness: whitespace values count as missing; severity graded
    (title/description warning, image-only info).
  - content/eeat-signals: transparency signal reads contentText not raw html;
    about-link must be same-host.

- Updated dependencies [cc24997]
- Updated dependencies [3c9cb0d]
  - @pseolint/core@0.7.2

## 0.7.1

### Patch Changes

- ce06ef7: v0.7.1: rule false-positive elimination batch (post unique-value design review).

  Stops the engine flagging healthy sites without weakening real detection. Each fix
  is TDD'd and validated against the reputable-pSEO fixtures.

  - **links/orphan-pages, links/cluster-connectivity**: suppressed on sampled crawls
    (the linking/target page is often un-fetched; reliable only on a full crawl).
  - **tech/canonical-consistency**: collapse "canonicalizes outside crawl scope" to
    one site-level note when all pages point at the same alternate host (staging/
    preview/localhost), instead of one finding per page; dedup HTTP-vs-HTML.
  - **tech/sitemap-completeness**: normalize sitemap URLs before the set-diff (kills
    trailing-slash/query false "missing"); demote the missing aggregate to warning.
  - **schema/consistency**: flag @type variance per template cluster (structureSignature),
    not site-wide (was a guaranteed FP on any multi-template site).
  - **aeo/crawler-access**: honor robots `Allow` directives per RFC 9309 (allow-all
    no longer reported as fully blocked).
  - **Severity/confidence bands**: error/critical demoted to warning on weak or
    forecast signals: thin-content medium band, summary-bait, translation-no-op,
    entity-swap (low mask coverage), soft-404 (OR-weighted confidence model).

  Note: bundled as a patch (0.x) despite a behavior/scoring shift and the
  `rules.uniqueValueMinWords` → `rules.uniqueValueDensity` config rename.

- Updated dependencies [d9797e4]
- Updated dependencies [ce06ef7]
  - @pseolint/core@0.7.1

## 0.7.0

### Minor Changes

- Unified to the 0.7.0 release line (calibration & authority foundations).

### Patch Changes

- Updated dependencies [ba1c6ca]
- Updated dependencies
  - @pseolint/core@0.7.0

## 0.4.6

### Patch Changes

- Updated dependencies [44d018f]
- Updated dependencies [ea4e822]
  - @pseolint/core@0.6.6

## 0.4.5

### Patch Changes

- surface partial-coverage (`truncated`) audits in the GitHub Action gate

  The core engine now returns `AuditSummary.truncated` / `truncatedReason` when the
  backpressure watchdog aborts a crawl mid-flight, in which case the report is
  partial and verdict/risk/counts are lower bounds. The Action gated CI pass/fail
  solely on `summary.risk` and ignored `truncated`, so a partial audit could
  silently PASS a CI gate on incomplete coverage.

  The Action now makes the partial status unmissable. On a truncated run it emits a
  `core.warning` naming the reason and page count, sets two new outputs
  (`truncated`, `truncated-reason`), and adds a ⚠ blockquote to the PR comment
  ("Partial coverage: crawl aborted … treat a pass as provisional"). A partial run
  is not auto-failed (a partial pass is still informative), but a new optional input
  `fail-on-truncated` (default `false`) lets workflows opt into failing the check
  when coverage was partial even if risk is under threshold. `action.yml` now
  documents all outputs (`score`, `risk`, `verdict`, `pageCount`, `truncated`,
  `truncated-reason`) and the new input.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @pseolint/core@0.6.5

## 0.4.4

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.6.4

## 0.4.3

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.4.3

## 0.4.2

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.4.1

## 0.1.2

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.4.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.3.3

## 0.1.0

### Minor Changes

- 01627a8: feat: add AEO rule category with 8 rules for AI Overview readiness

  Introduces `aeo/*`, a new scored rule category focused on Answer Engine
  Optimization. Brings the total to **42 rules across 8 categories** (7 scored

  - `data/*`). While SpamBrain rules protect against Google penalties, AEO
    rules audit whether pSEO pages are structured to be cited in AI Overviews
    (ChatGPT, Perplexity, Gemini, Claude, Google AI Overviews). Sites invisible
    to AI Overviews lose ~68% of traffic vs ~12% for cited sites.

  New rules:

  - `aeo/llms-txt`: checks for `/llms.txt` at the origin and validates the
    minimal shape (H1 title, at least one `##` section, markdown link entries).
  - `aeo/crawler-access`: parses `robots.txt` per user-agent and flags blocked
    AI crawlers (GPTBot, ChatGPT-User, ClaudeBot, PerplexityBot, Bytespider,
    Google-Extended, CCBot, Applebot-Extended). Warns per blocked crawler,
    errors when all are blocked.
  - `aeo/freshness-signals`: checks each page for a dateModified signal
    (JSON-LD, `article:modified_time`, visible "Last updated" text). Warns when
    absent, emits info when older than 180 days.
  - `aeo/faq-coverage`: detects FAQ-style content (question-phrased H2s or
    URL patterns like `/how-to-*`, `/what-is-*`, `*-faq`) that lacks FAQPage
    or HowTo JSON-LD.
  - `aeo/answer-first`: scores the first paragraph after the H1 for
    extractable-answer quality: concrete facts, named entities, complete
    sentence, boilerplate detection, and template-opener detection via entity
    masking across the corpus.
  - `aeo/citable-facts`: counts unique, entity-specific citable facts per page
    (dollar amounts, percentages, timeframes, dates, Form numbers). Filters out
    template facts shared across the majority of masked pages.
  - `aeo/non-replicable-value`: detects pages that are pure informational text
    with no interactive element, downloadable asset, or gated content: pages
    AI can fully summarize without sending a click.
  - `aeo/content-modularity`: splits pages by H2/H3 and flags sections that
    aren't independently extractable (cross-references like "as mentioned above",
    vague headings like "More Info", paragraphs over 200 words).

  ### Scoring

  Category weights re-balanced. `aeo` joins the composite score at 15%:

      before (0.2.x): spam 0.40 / content 0.25 / links 0.15 / tech 0.10 / schema 0.05 / cannibal 0.05
      after  (0.3.0): spam 0.35 / content 0.20 / aeo  0.15 / links 0.12 / tech 0.08 / schema 0.05 / cannibal 0.05

  `AuditSummary.categoryScores` now includes an `aeo` field.

  ### Config

  New flat threshold keys in `AuditOptions.rules` (all optional, sensible
  defaults):

  - `answerFirstMaxWords` (default 100): opener length cap for `aeo/answer-first`
  - `citableFactsMin` (default 3): below this a page errors
  - `citableFactsTarget` (default 8): at or above this a page passes
  - `freshnessMaxStaleDays` (default 180): age at which `dateModified` is flagged stale
  - `modularityMaxParagraphWords` (default 200): `aeo/content-modularity`
  - `modularityMinSelfContainedRatio` (default 0.7): `aeo/content-modularity`
  - `faqMinQuestionHeadings` (default 2): `aeo/faq-coverage`

  Page-group `overrides` still apply normally for severity tuning.

  ### AEO sub-score and console section

  `categoryScores.aeo` is the sub-score (raw 0–100 damage; lower is better) and
  has its own label scheme distinct from the SpamBrain Risk label:

  - 0–20 **AI-Ready**: pages structured for citation
  - 21–40 **Partial**: some citable, others vulnerable
  - 41–60 **Vulnerable**: most pages will be summarized away without clicks
  - 61–80 **Invisible**: pages offer nothing AI can't synthesize itself
  - 81–100 **Ghost**: blocked from AI + no citable structure; traffic will crater

  `aeoScoreLabel(score)` is exported from `@pseolint/core` so downstream formatters
  can surface the label. The console formatter renders a dedicated
  **AEO: AI Overview Readiness** section between group scores and AI triage when
  any `aeo/*` findings are present.

  ### AI triage

  Prompt bumped to `1.1.0` (additive). The system prompt now explicitly
  distinguishes two threat families: **SpamBrain penalty risk** (spam/cannibal/
  content/data/tech/schema/links) and **AI Overview invisibility** (aeo/\*), and
  asks for at least one root cause from each when both families are present. A
  new `findingCountByCategory` field in the prompt payload gives the model
  per-category totals for weighting.

### Patch Changes

- Updated dependencies [01627a8]
- Updated dependencies [bfcccc0]
  - @pseolint/core@0.3.0

## 0.0.1

### Patch Changes

- Updated dependencies
  - @pseolint/core@0.2.2
