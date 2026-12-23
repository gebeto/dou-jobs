# Proposal

## Why

The root `README.md` has grown to about 240 lines. It repeats what the `@dou-jobs/parser` and `dou-jobs` READMEs already say (the job fields, limitations, CLI usage), and it is also the only documentation for the website and for releasing. Each package should document itself, and the root should be a short entry point that links to them.

## What Changes

- Shorten the root `README.md` to an index of about 60 lines:
  - keep the title, deploy badge, pitch, live-site link and `npx dou-jobs` example
  - add a packages table with one line per package (`parser`, `cli`, `web`), each linking to that package's README
  - keep Requirements and Getting started, but drop the "use the parser from this checkout" paragraph
  - replace the Releasing section with a link to `RELEASING.md`
  - keep License and Contact
  - remove Features, the scrape/build/publish pipeline, Ranking, Stack filter, Output format, Project structure, Automatic updates and Limitations
- Add `packages/web/README.md`, the site's own documentation, with the content moved from the root:
  - Features
  - the scrape → build → deploy pipeline
  - Ranking (`cv_tags.json`, `npm run rank`)
  - Stack filter (`stack_filters.json`)
  - Output: `jobs.json` and `dist/jobs.json`, linking to the parser README for the job fields and listing only the `score`/`tags` the site adds
  - Automatic updates and the setup a fork needs
  - the web package's folder layout
- Add a root `RELEASING.md` with the full release instructions moved from the root README:
  - both tag flows (`@dou-jobs/parser@<v>` → `publish.yml`, `dou-jobs@<v>` → `publish-cli.yml`)
  - trusted-publisher setup and the OIDC error
  - publishing the parser before a CLI release that depends on it
  - publishing the first version by hand
  - the note that a tag push does not redeploy the site
- The `packages/parser` and `packages/cli` READMEs stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change only touches documentation, so no spec-level behavior changes and the change sets `skip_specs: true`. The `package-publish` and `cli-publish` specs require each npm tarball to ship its package's README; this change keeps both of those READMEs as they are.

## Impact

- Files: `README.md` (rewritten), `packages/web/README.md` (new), `RELEASING.md` (new).
- No code, workflow, package or dependency changes. The site and the npm packages behave the same.
- Links: relative links that point into the root README's old sections (for example `#stack-filter`) must point to the new files instead.
