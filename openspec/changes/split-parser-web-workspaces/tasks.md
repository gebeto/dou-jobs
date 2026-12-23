# Tasks

## 1. Workspace scaffolding

- [x] 1.1 Make the root `package.json` private with `"workspaces": ["packages/*"]` and `"type": "module"`. Create `packages/parser/package.json` (`dou-parser`, ESM, `exports`, `bin`, `files`, `engines.node >=22`, deps `cheerio` and `turndown` ^7) and `packages/web/package.json` (`dou-parser-web`, private, ESM, dep `"dou-parser": "*"`). Verify that `npm install` succeeds and that `node_modules/dou-parser` is a symlink to `packages/parser`.
- [x] 1.2 `git mv` `src/rank.js`, `src/build.js`, `src/ui.html`, `cv_tags.json` and `stack_filters.json` into `packages/web/` (`src/` for code). Point the root scripts `parse`, `build`, `rank`, `serve` at `-w packages/web` and `test` at `--workspaces --if-present`. Verify with `git status` that the moves show as renames.

## 2. Parser: listing scraping

- [x] 2.1 Add `src/text.js` (`clean`) and `src/http.js` (User-Agent, GET/POST helpers that throw `<METHOD> <url> failed: <status>`), ported from `src/parse.js`. Verify with unit tests for `clean` (non-breaking spaces, whitespace runs, trimming).
- [x] 2.2 Implement the URL checks for supported listings and the "load more" endpoint derivation in `src/list.js`. Verify with tests for the DefTech board with and without a trailing slash, the search URL with a query, and the unsupported-URL error raised without any `fetch` call.
- [x] 2.3 Port the vacancy-row parsing, the handshake, paging, the 300 ms delay (`delayMs` option), dedupe and `onProgress` into `parseList`, with no file writes or stdout output. Save trimmed fixtures (listing page, XHR batch, last batch) and verify with stubbed-`fetch` tests for each `job-scraping` scenario: CSRF missing, `last: true`, error/zero `num` batch, non-2xx on the first page and on "load more", dedupe order, link query stripped, missing city.

## 3. Parser: job detail

- [x] 3.1 Add fixtures for a DefTech vacancy with a badge and a `jobs.dou.ua` vacancy without one. Implement `parseJob` in `src/job.js` (URL checks, field extraction, turndown Markdown, the "no vacancy found" error). Verify with tests for each `job-detail-parsing` scenario, including that `date`/`badges` and `company` are kept apart, that a list section turns into `**heading**` plus `- ` lines, that there are no HTML tags in `description`, and the 404 error.

## 4. Parser: public API, CLI and docs

- [x] 4.1 Add `src/index.js` exporting `parseList` and `parseJob`, and a hand-written `index.d.ts` (Job, JobDetail, ParseListOptions). Verify that `node -e 'import("dou-parser").then(m => console.log(Object.keys(m)))'` prints exactly those two names, and that `npx tsc --noEmit` on a small typed usage file under `test/` passes.
- [x] 4.2 Implement `bin/cli.js` with `parseArgs`: the `list` and `job` commands, `--quiet`, `--help`, `--version`, exit codes 0/1/2, JSON only on stdout. Verify with spawn tests (fetch stubbed through a `--import` preload) for every `parser-cli` scenario, including `| jq`-style validity of stdout while progress goes to stderr.
- [x] 4.3 Write `packages/parser/README.md` (install, CLI usage, API, output fields for `Job` and `JobDetail`, limitations) and copy `LICENSE`. Verify that the README examples run against a live board once by hand, and that `npm pack --dry-run -w dou-parser` lists only `src/`, `bin/`, `index.d.ts`, `README.md`, `LICENSE` and `package.json`.

## 5. Web package on the parser

- [x] 5.1 Add `packages/web/src/resources.js` (move the `resources` list there as `{ name, url }`) and `packages/web/src/parse.js`, which calls `parseList(resources[0].url)`, writes `packages/web/jobs.json` pretty-printed, prints progress to stderr and finishes with `saved <N> jobs to jobs.json`. On failure it exits non-zero without writing. Delete the old `src/parse.js`. Verify that `npm run parse` from the root produces `packages/web/jobs.json` with the same fields as before.
- [x] 5.2 Convert `rank.js` and `build.js` to ESM and resolve paths relative to the web package (`import.meta.dirname`). Verify that `npm run build` writes `packages/web/dist/{index.html,jobs.json,stack_filters.json}`, that `npm run build` without `jobs.json` fails with the existing message, and that `npm run rank -- 5` prints 5 lines plus the summary.
- [x] 5.3 Add `node:test` tests for `rank.js` covering the `job-ranking` scenarios (hyphenated and duplicate tags, word boundaries, title double-scoring, stable ties). Verify that `npm test` passes from the root.
- [x] 5.4 Update `.gitignore` if needed so that `packages/web/jobs.json` and `packages/web/dist` stay ignored. Verify with `git status --ignored` after parse and build.

## 6. CI

- [ ] 6.1 Update `.github/workflows/pages.yml`: add an `npm test` step before parse, and upload `packages/web/dist`. Keep the triggers, concurrency and permissions. Verify with a `workflow_dispatch` run (or a push to `main`) that deploys a site matching the previous one.
- [x] 6.2 Add `.github/workflows/publish.yml` (tag `parser-v*`, Node 24, `contents: read` + `id-token: write`, `npm ci`, tag/version check, `npm test -w dou-parser`, `npm publish -w dou-parser --access public`, no token). Verify the version-check step locally by running its shell line with a mismatching `GITHUB_REF_NAME` (it must exit non-zero), and check the workflow syntax with `actionlint` if available.

## 7. Docs and final integration

- [x] 7.1 Update the root `README.md`: the workspace layout, the new paths (`packages/web/jobs.json`, `packages/web/dist`, the configs), the parser package and CLI with a link to its README, Node ≥ 22, and the release steps (bump, tag `parser-v<version>`). Verify that every command in "Getting started" runs as written from a clean clone.
- [x] 7.2 End-to-end check from a clean checkout: `npm ci && npm test && npm run parse && npm run build`, then `npx dou-parser list https://deftech.dou.ua/jobs --quiet | node -e 'JSON.parse(require("fs").readFileSync(0))'` and `npx dou-parser job <a link from jobs.json>`. Verify that all of them exit 0 and that `openspec validate split-parser-web-workspaces --strict` passes.

## Workflow follow-up

- Owner, one time: publish the first version by hand (`npm publish -w dou-parser --access public`) and register `gebeto/dou-parser` / `publish.yml` as a trusted publisher on npmjs.com. Then push the first `parser-v*` tag to confirm that CI publishing works.
- After archiving, update the `## Purpose` of `openspec/specs/job-scraping/spec.md` and `openspec/specs/site-build/spec.md`, which still mention the root `jobs.json` and only the DefTech board.
- Follow-up change: show several resources on the site.
