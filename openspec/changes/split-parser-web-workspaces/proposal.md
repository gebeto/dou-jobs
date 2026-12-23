# Proposal

## Why

The DOU scraper, the owner's CV ranking and the GitHub Pages site all live in one CommonJS app. The scraper only works through `npm run parse`, can only read the hard-coded first resource, writes straight to `jobs.json` and cannot be installed or reused. Splitting the parsing into its own npm package, with a CLI, makes it usable on its own and leaves the site as one consumer of it. The new `parseJob` also reads the full text of a single vacancy, which nothing reads today.

## What Changes

- Turn the repo into an npm workspaces monorepo with two packages:
  - `packages/parser`, published to npm as `dou-parser`. It only parses: it takes a DOU URL and returns plain JSON. It has no resources list, no ranking and no file output. It is ESM only and ships type definitions.
  - `packages/web`, private. It owns the resources list, CV ranking (`cv_tags.json`), stack filters, the build and the search page. The site stays the same.
- **NEW** Parse any DOU listing URL (DefTech board or `jobs.dou.ua/vacancies` search). The "load more" endpoint is derived from the listing URL instead of being configured by hand.
- **NEW** Parse a single vacancy page into a job detail record with its full description converted to Markdown.
- **NEW** `dou-parser` CLI: `dou-parser list <url>` and `dou-parser job <url>` print JSON on stdout and progress on stderr.
- **NEW** Publish `dou-parser` to npm from CI when a `parser-v<version>` tag is pushed, using npm trusted publishing with provenance.
- **BREAKING** (repo layout): `src/`, `cv_tags.json` and `stack_filters.json` move under `packages/web/`. The scraped file becomes `packages/web/jobs.json` and the site output becomes `packages/web/dist/`. The root `npm run parse|build|rank|serve` scripts keep working by forwarding to the web package.
- The whole repo moves from CommonJS to ESM.

Out of scope: showing more than one resource on the site (a later change), and moving ranking into the parser.

## Capabilities

### New Capabilities
- `parser-cli`: the `dou-parser` command line: `list` and `job` commands, JSON on stdout, progress and errors on stderr, exit codes, help and version.
- `job-detail-parsing`: reading one DOU vacancy page into a job detail record with a Markdown description.
- `package-publish`: releasing the parser to npm from a version tag, including the tag/version check and provenance.

### Modified Capabilities
- `job-scraping`: the source becomes any supported DOU listing URL, with the "load more" endpoint derived from it. Failures are reported as errors instead of exiting the process. Progress goes to stderr. Writing `jobs.json` (now `packages/web/jobs.json`, from the web package's first configured resource) becomes the site's parse step.
- `site-build`: input and output paths move into `packages/web/`.
- `job-ranking`: `cv_tags.json` and `jobs.json` are read from `packages/web/`.
- `scheduled-deploy`: the workflow runs the web package's parse and build and publishes `packages/web/dist/`.

## Impact

- Code: `src/parse.js` is split into `packages/parser` (parsing and CLI) and `packages/web` (parse step). `src/rank.js`, `src/build.js` and `src/ui.html` move to `packages/web`. Everything is converted to ESM.
- Dependencies: `cheerio` moves to the parser. New parser dependency: `turndown`. The parser declares `engines.node`.
- CI: `.github/workflows/pages.yml` changes paths. New `.github/workflows/publish.yml`.
- npm: new public package `dou-parser`. The first publish and the trusted-publisher setup on npmjs.com are manual one-time steps for the owner.
- Docs: the root README is updated for the new layout. New `packages/parser/README.md` for the npm page.
