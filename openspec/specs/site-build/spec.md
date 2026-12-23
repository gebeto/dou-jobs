# site-build Specification

## Purpose

Turns the scraped data and the search page into a self-contained static folder (`dist/`) that can be served as-is, for example by GitHub Pages.

## Requirements

### Requirement: Requires scraped data
`npm run build` SHALL fail when `packages/web/jobs.json` does not exist: it SHALL print `jobs.json not found, run \`npm run parse\` first` and exit with a non-zero status, leaving `packages/web/dist/` untouched.

#### Scenario: Build before scrape
- **WHEN** the user runs `npm run build` and there is no `packages/web/jobs.json`
- **THEN** the build exits non-zero with that message

### Requirement: Clean output folder
The build SHALL delete `packages/web/dist/` and recreate it empty before writing anything, so no file from an earlier build remains.

#### Scenario: Stale file in dist
- **WHEN** `packages/web/dist/` contains a file from an earlier build that the current build does not produce
- **THEN** that file is gone after the build

### Requirement: Page entry point
The build SHALL copy the search page (`packages/web/src/ui.html`) to `packages/web/dist/index.html` unchanged.

#### Scenario: Built site
- **WHEN** the build succeeds
- **THEN** `packages/web/dist/index.html` exists and equals `packages/web/src/ui.html`

### Requirement: Optional stack filter config
When `packages/web/stack_filters.json` exists, the build SHALL copy it to `packages/web/dist/stack_filters.json`. When it is missing, the build SHALL print a warning that the stack filter is disabled and continue.

#### Scenario: Config missing
- **WHEN** there is no `packages/web/stack_filters.json`
- **THEN** the build succeeds, warns `stack_filters.json not found, stack filter disabled`, and `packages/web/dist/` has no `stack_filters.json`

### Requirement: Published jobs data
The build SHALL write `packages/web/dist/jobs.json` as compact JSON. When `packages/web/cv_tags.json` exists, the jobs SHALL be ranked first (adding `score` and `tags`, sorted by score) and the build SHALL print `ranked <N> jobs by cv_tags.json`. When it is missing, jobs SHALL be written in scrape order without `score` or `tags`, with a warning.

#### Scenario: Ranked build
- **WHEN** `packages/web/cv_tags.json` exists
- **THEN** `packages/web/dist/jobs.json` lists jobs with `score` and `tags`, highest score first

#### Scenario: Unranked build
- **WHEN** `packages/web/cv_tags.json` is missing
- **THEN** the build succeeds, warns `cv_tags.json not found, jobs left unranked`, and `packages/web/dist/jobs.json` matches `packages/web/jobs.json` in content and order
