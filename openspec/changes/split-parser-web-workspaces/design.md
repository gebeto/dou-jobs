# Design

## Context

Today everything is one CommonJS package: `src/parse.js` (scraper with a hard-coded `resources` array, logs to stdout, writes `jobs.json`), `src/rank.js`, `src/build.js` and `src/ui.html`, with `cv_tags.json` and `stack_filters.json` at the root. The only dependency is `cheerio`. There are no tests (`npm test` is a stub). CI runs `npm ci → parse → build` on Node 22 and uploads `dist/`.

DefTech (`deftech.dou.ua`) and `jobs.dou.ua` share the same markup on both listing and vacancy pages. This was checked on live pages: vacancy pages use `.b-vacancy h1`, `.b-compinfo .l-n a`, `.l-vacancy .date` with `.badge` links inside, `.l-vacancy .place`, and `.vacancy-section` for the body. A single parser therefore covers both boards.

See proposal.md for motivation and scope.

## Goals / Non-Goals

**Goals:**
- One parser implementation, used both by the published package and by the site, so the site always runs the code in the repo.
- Parser output and behaviour that can be tested offline from saved HTML fixtures.
- No build step in either package.

**Non-Goals:**
- Showing more than one resource on the site, or changing `ui.html`.
- Parsing boards other than DOU, retries, rate limiting beyond the existing 300 ms delay, or caching.
- A programmatic API for ranking.

## Decisions

### 1. Layout: npm workspaces, root forwards scripts

```
package.json            private, "workspaces": ["packages/*"], "type": "module"
                        scripts: parse/build/rank/serve -> "-w packages/web", test -> "--workspaces"
package-lock.json       single lockfile for both packages
packages/parser/        name "dou-parser", public
  package.json          "type": "module", "exports": {".": {types, default}}, "bin", "files", "engines"
  src/index.js          re-exports parseList, parseJob
  src/list.js           listing: URL checks, endpoint derivation, handshake, paging, dedupe
  src/job.js            vacancy page -> JobDetail, Markdown via turndown
  src/http.js           User-Agent, GET helper that throws "<METHOD> <url> failed: <status>"
  src/text.js           clean() shared by list and job
  bin/cli.js            dou-parser executable
  index.d.ts            Job, JobDetail, ParseListOptions, parseList, parseJob
  test/                 node:test + fixtures/ (excluded from the tarball by "files")
  README.md, LICENSE
packages/web/           name "dou-parser-web" (private: true), "type": "module"
  package.json          deps: { "dou-parser": "*" }
  src/resources.js      export const resources = [{ name, url }, ...]
  src/parse.js          parseList(resources[0].url) -> jobs.json, progress to stderr
  src/rank.js, src/build.js, src/ui.html
  cv_tags.json, stack_filters.json, jobs.json (ignored), dist/ (ignored)
```

Files are moved with `git mv` so their history is kept. *Alternative:* `apps/` + `packages/` folders, or pnpm/Turborepo. That's overkill for two packages, and you asked for npm workspaces.

### 2. Web depends on the parser through the workspace link

`"dou-parser": "*"` in `packages/web` always resolves to the local `packages/parser` symlink, so CI and local runs use the parser from the repo (scheduled-deploy "Unreleased parser fix"). *Alternative:* pin a published version. That would put an npm release between every parser fix and the site, with no benefit for a site in the same repo.

### 3. ESM everywhere, Node ≥ 22

Both packages are `"type": "module"`. The parser declares `"engines": { "node": ">=22" }`, since Node 20 reached end of life in April 2026. The code relies on global `fetch` and `Headers.getSetCookie()`. CommonJS consumers on Node 22 can still `require()` the package, because require(esm) is unflagged there. Types are a hand-written `index.d.ts`, with JSDoc in the source that points to it. *Alternative:* TypeScript with a dual build. You rejected this to keep a no-build repo.

### 4. Parser API: thin network layer over pure HTML functions

```
parseList(url, { onProgress?, delayMs = 300 }) -> Promise<Job[]>
    onProgress({ count, total })        total: number | "?"
parseJob(url) -> Promise<JobDetail>
```

Internally, `list.js` and `job.js` split into pure functions (`parseListHtml(html)`, `parseJobHtml(html, url)`, `listingEndpoints(url)`, `vacancyLink(url)`) and the fetching code. The pure functions are what the tests target. They stay out of the public API (not in `exports`), so the published surface is just `parseList` and `parseJob` and can change internally without a major version. Errors are plain `Error`s with messages, and `cause` is set where wrapping. *Alternative:* an event emitter or async iterator for progress. A single callback is enough for the CLI and the web parse step.

### 5. URL handling

- Listing: parse with `URL`. Accept host `deftech.dou.ua` with a path of `/jobs` or `/jobs/`, and host `jobs.dou.ua` with a path of `/vacancies/` (a missing trailing slash is normalized). Endpoint = `origin + path-with-trailing-slash + "xhr-load/" + search`. The `Referer` is the listing URL as given (normalized).
- Vacancy: the host is one of the two, and the path matches `/companies/<slug>/vacancies/<digits>/?`, optionally prefixed by `/jobs` on DefTech. `link` is the normalized URL without its query string. DefTech's own vacancy links in listings point to `deftech.dou.ua/jobs/companies/...`, which this pattern covers.

### 6. Job detail extraction and Markdown

- `title`: `.b-vacancy h1`. `company`: text of the first `a` in `.b-compinfo .l-n`, which leaves out the "Всі вакансії компанії" link. `date`: the direct text nodes of `.l-vacancy .date`, so badge text is skipped. `badges`: `.l-vacancy .date .badge`. `location`: `.l-vacancy .place`. `salary`: `.l-vacancy .salary`, an empty string when absent.
- `description`: the inner HTML of `.vacancy-section`, passed through `turndown` with `headingStyle: "atx"`, `bulletListMarker: "-"`, `strongDelimiter: "**"`. Non-breaking spaces become plain spaces, runs of 3 or more newlines collapse to 2, and the result is trimmed. Share and reply widgets sit outside `.vacancy-section`, so selecting it is enough to drop them.
- A page where `h1` or `.vacancy-section` is missing throws `no vacancy found at <url>`.

*Alternative:* a hand-written converter for `b/p/ul/li/br/a`. That would be smaller, but `turndown` handles nesting and escaping properly, and you chose it.

### 7. CLI

`bin/cli.js` uses `node:util`'s `parseArgs`, so there's no CLI dependency. Commands: `list <url>`, `job <url>`. Flags: `-q/--quiet`, `-h/--help`, `-v/--version` (the version is read from the package's own `package.json`). Results go to stdout as `JSON.stringify(x, null, 2) + "\n"`. Progress and `error: <message>` go to stderr. Exit codes: 0 on success, 1 when parsing fails, 2 on usage errors.

### 8. Tests

The parser uses `node:test` with fixtures. Saved and trimmed HTML for a DefTech listing first page, an XHR "load more" JSON response, a DefTech vacancy with a badge, and a `jobs.dou.ua` vacancy without one. Network paths are tested by stubbing `globalThis.fetch` with a fixture router, which covers the handshake, paging stop rules, the 300 ms delay (as an option, set to 0 in tests), HTTP failures and the CSRF error. CLI tests spawn `bin/cli.js` with `--import` of a test-only preload that installs the same fetch stub, and assert on stdout, stderr and exit codes. The web package gets `node:test` tests for `rank.js` that cover the existing ranking scenarios. No test touches the network.

### 9. CI

- `pages.yml`: still triggered by `push: branches: [main]`, the schedule and dispatch. Tag pushes never match a `branches` filter, so release tags don't deploy. Steps: `npm ci`, `npm test`, `npm run parse`, `npm run build`, then upload `packages/web/dist`.
- `publish.yml`: `on: push: tags: ["parser-v*"]`, `permissions: { contents: read, id-token: write }`. It uses Node 24, because trusted publishing needs npm ≥ 11.5.1 and Node 22 ships npm 10. Steps: `npm ci`, check that `${GITHUB_REF_NAME#parser-v}` equals `node -p 'require("./packages/parser/package.json").version'`, `npm test -w dou-parser`, `npm publish -w dou-parser --access public`. Trusted publishing attaches provenance automatically, and no `NODE_AUTH_TOKEN` is set.

## Risks / Trade-offs

- **[Risk]** DOU changes its markup, and both the site and the published CLI break. → Fixtures make the breakage obvious in tests, the parser fails loudly with "no vacancy found" or "CSRF token not found" instead of returning empty data, and the README limitation stays.
- **[Risk]** Someone takes the `dou-parser` name on npm before the first publish. → Do the manual first publish early, right after the parser package exists. The fallback is a scoped name, which only changes `package.json` and the docs.
- **[Risk]** Trusted publishing is misconfigured, so the first tag release fails. → The failure publishes nothing. Fix the npmjs.com settings and re-run the workflow for the same tag.
- **[Trade-off]** Moving `jobs.json`, `dist/`, `cv_tags.json` and `stack_filters.json` under `packages/web` breaks muscle memory and any local scripts. → The root scripts keep the same names, and the README documents the new paths.
- **[Trade-off]** Turndown's output can change between versions. → Pin a caret range on 7.x, and cover the shape of the Markdown with a fixture test.
- **[Trade-off]** `engines >=22` excludes Node 20 users. → Node 20 is already end of life, and the dated `engines` field is easy to relax later if needed.

## Migration Plan

1. Land the restructure on `main` in one change. The next scheduled deploy proves the site still builds, and its output should match the previous `dist/jobs.json` in shape.
2. Owner, one time: run `npm publish -w dou-parser --access public` locally to create the package, then on npmjs.com add a trusted publisher for repo `gebeto/dou-parser` with workflow `publish.yml`, and optionally turn on "require 2FA and disallow tokens".
3. Later releases: bump `packages/parser/package.json`, commit, then `git tag parser-v<version> && git push --tags`.

Rollback: revert the restructure commit, and the site goes back to the old layout. A bad npm version is deprecated (`npm deprecate`) and a fixed patch is released, rather than unpublishing.

## Open Questions

- Initial parser version: `0.1.0` (signals that the API may still change) or `1.0.0`. This only affects `package.json` and the first tag.
