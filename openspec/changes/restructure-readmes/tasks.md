# Tasks

## 1. Web package README

- [x] 1.1 Create `packages/web/README.md`. Move in Features, the scrape → build → deploy pipeline, Ranking (`cv_tags.json`, `npm run rank`), Stack filter (`stack_filters.json` format and selection rules) and Automatic updates and fork setup from the root README. Change paths to be relative to `packages/web`. Verify: every section is there, and its in-page anchors (`#ranking`, `#stack-filter`) resolve.
- [x] 1.2 Add an Output section to `packages/web/README.md`. It covers `jobs.json` and `dist/jobs.json`, links to the parser README's `Job` table for the base fields, and documents only the `score` and `tags` fields. Verify: no copy of the parser's field table remains.
- [x] 1.3 Add the web package's folder layout (`src/`, `test/`, config files, and the git-ignored `jobs.json` and `dist/`) to `packages/web/README.md`. Verify: every listed path exists with `ls packages/web packages/web/src`.

## 2. Release guide

- [x] 2.1 Create a root `RELEASING.md` with the full Releasing content from the root README: the `@dou-jobs/parser` and `dou-jobs` tag flows, trusted-publisher setup and the OIDC error, publishing the parser before a CLI release that depends on it, the first publish by hand, and the note that a tag push doesn't redeploy the site. Verify: the workflow links (`.github/workflows/publish.yml`, `.github/workflows/publish-cli.yml`) resolve from the repo root.

## 3. Root README

- [x] 3.1 Rewrite the root `README.md` as an index. Keep the title, badge, pitch, live-site link and `npx dou-jobs` example. Add a packages table linking `packages/parser/README.md`, `packages/cli/README.md` and `packages/web/README.md`. Keep Requirements and Getting started, dropping the "use the parser from this checkout" paragraph. Add a one-line Releasing pointer to `RELEASING.md`. Keep License and Contact. Verify: `wc -l README.md` is about 60, and none of the removed sections remain.
- [x] 3.2 Check every relative link in `README.md`, `packages/web/README.md` and `RELEASING.md`, and confirm that no link still points to an old root anchor such as `#stack-filter` or `#ranking`. Verify: each linked file exists, e.g. with a `grep -o '](\([^)#]*\)' … | xargs ls` pass, and `grep -n '#stack-filter\|#ranking' README.md` returns nothing.
- [x] 3.3 Confirm that `packages/parser/README.md` and `packages/cli/README.md` are unchanged (`git diff --stat packages/parser packages/cli` is empty) and that the moved content isn't duplicated: the job field table appears only in the parser README.
