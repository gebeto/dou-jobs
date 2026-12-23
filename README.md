# DOU DefTech Jobs

[![Deploy to GitHub Pages](https://github.com/gebeto/dou-jobs/actions/workflows/pages.yml/badge.svg)](https://github.com/gebeto/dou-jobs/actions/workflows/pages.yml)

A fast, searchable list of every vacancy on the [DOU DefTech job board](https://deftech.dou.ua/jobs/), updated every day.

**Why?** The DefTech board shows only a few vacancies at a time, so you keep clicking "Більше вакансій" (More vacancies), and you can't search across all of them. This project collects every vacancy into one JSON file and puts it on a simple page where you can search everything instantly.

👉 **Live site:** https://gebeto.github.io/dou-jobs/

The scraper is also published on npm: the [`dou-jobs`](packages/cli/README.md) command turns any DOU listing or vacancy page into JSON, and the [`@dou-jobs/parser`](packages/parser/README.md) library does the same from Node.js:

```bash
npx dou-jobs list https://deftech.dou.ua/jobs > jobs.json
npx dou-jobs job https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/
```

## Features

- Finds every vacancy on the board, not just the first page
- Instant search across title, company, location, description and matched tags
- Multi-word search: `react kyiv` finds jobs that contain *both* words
- Highlights matching words
- Location filter: "all" plus the 5 cities with the most jobs, also on keys `0`–`5`
- Stack filter: pick languages and libraries (Python → Django, React → Next.js…), see [Stack filter](#stack-filter)
- CV match: each job shows a `▲ score` badge and the CV tags it matched, best matches first (see [Ranking](#ranking))
- Summary stats (jobs, companies, cities, remote, last update) and a top-hiring-companies panel; click a company to search for it
- Keyboard: `/` focuses search, `Esc` clears it
- Links you can share keep the search, city and stack: https://gebeto.github.io/dou-jobs/#q=react%20kyiv&loc=Київ&stack=python
- Dark mode follows your system setting
- Refreshes itself every day through GitHub Actions

## How it works

The repo is an npm workspaces monorepo with three packages:

- [`packages/parser`](packages/parser) is the `@dou-jobs/parser` npm package, a library only. It only parses: it takes a DOU URL and returns JSON.
- [`packages/cli`](packages/cli) is the `dou-jobs` npm package, which installs the `dou-jobs` command. It is a thin wrapper around `@dou-jobs/parser`.
- [`packages/web`](packages/web) is the site (private). It owns the list of resources, the CV ranking, the stack filters and the search page, and uses the parser from the repo through the workspace link.

The root scripts forward to the web package:

1. **Scrape** (`npm run parse`): [`packages/web/src/parse.js`](packages/web/src/parse.js) runs the parser on the first listing in [`packages/web/src/resources.js`](packages/web/src/resources.js). The parser opens the job board and keeps loading more vacancies until there are none left, the same as clicking "More vacancies" by hand. It removes duplicates, and the step saves everything to `packages/web/jobs.json`. If any request fails, it exits with an error and leaves the old file alone.
2. **Build** (`npm run build`): [`packages/web/src/build.js`](packages/web/src/build.js) recreates the `packages/web/dist/` folder with:
   - `index.html`: the search page, copied from [`packages/web/src/ui.html`](packages/web/src/ui.html)
   - `jobs.json`: the scraped jobs, ranked by [`packages/web/cv_tags.json`](packages/web/cv_tags.json) if it exists
   - `stack_filters.json`: copied from [`packages/web/stack_filters.json`](packages/web/stack_filters.json) if it exists

   The build stops with an error if `packages/web/jobs.json` is missing, so run the scrape first.
3. **Publish**: a [GitHub Actions workflow](.github/workflows/pages.yml) runs the tests and both steps, then uploads `packages/web/dist/` to GitHub Pages.

## Ranking

[`packages/web/cv_tags.json`](packages/web/cv_tags.json) is a list of CV skill tags. At build time [`packages/web/src/rank.js`](packages/web/src/rank.js) checks each job's title and description for these tags (whole words only, case-insensitive) and adds `score` and `tags` to every job in `packages/web/dist/jobs.json`. Each matched tag is worth 1 point, and a tag found in the title is worth 2. The page lists the best matches first.

```bash
npm run rank       # print the top 20 jobs from packages/web/jobs.json (npm run rank -- 50 for more)
```

If `cv_tags.json` is missing, the build still runs and the jobs are left unranked.

## Stack filter

[`packages/web/stack_filters.json`](packages/web/stack_filters.json) defines the Stack row on the page. Each stack is a language or framework with its own keywords and a list of libraries:

```json
[
  {
    "id": "python",
    "label": "Python",
    "keywords": ["python"],
    "libs": [
      { "id": "django", "label": "Django", "keywords": ["django"] },
      { "id": "pytorch", "label": "PyTorch", "keywords": ["pytorch", "torch"] }
    ]
  }
]
```

- A job matches a stack or library when one of its keywords appears in the job's title, description or matched tags (whole words only, case-insensitive).
- Clicking a stack selects it and all its libraries; a row then opens where you can pick "Python only" or single libraries.
- Choices within one stack are combined with OR, different stacks with AND: Python + React shows jobs that mention some Python item *and* some React item.
- In links, the selection is stored as `stack=python,react/nextjs` (a library is `<stack id>/<lib id>`).

If `stack_filters.json` is missing, the build prints a warning and the Stack row is hidden.

## Requirements

- [Node.js](https://nodejs.org/) 22 or newer
- npm (comes with Node.js)

## Getting started

```bash
git clone https://github.com/gebeto/dou-jobs.git
cd dou-jobs
npm install

npm test         # run the parser, CLI and web tests (offline)
npm run parse    # scrape all vacancies into packages/web/jobs.json
npm run build    # build the site into packages/web/dist/
npm run serve    # preview at http://localhost:3000
npm run rank     # optional: print the best CV matches in the terminal
```

While it scrapes, the progress looks like `loaded 120 / 450`. It finishes with `saved N jobs to jobs.json`.

To use the parser from this checkout without the site, run the CLI (see the [CLI README](packages/cli/README.md), and the [parser README](packages/parser/README.md) for the API):

```bash
npx dou-jobs list "https://jobs.dou.ua/vacancies/?search=react" --quiet > react.json
```

## Output format

`packages/web/jobs.json` is a list of vacancies. Each vacancy has these fields:

| Field         | Description                                 |
| ------------- | ------------------------------------------- |
| `title`       | Job title                                   |
| `description` | Short description from the listing          |
| `link`        | URL of the full vacancy on DOU              |
| `location`    | City or cities (may be empty for remote)    |
| `company`     | Hiring company                              |
| `date`        | Publication date, as shown on DOU (Ukrainian) |

Example:

```json
{
  "title": "Technical Writer",
  "description": "Шукаємо Technical Writer для забезпечення якісного документування результатів Discovery-фази Defence продукту…",
  "link": "https://deftech.dou.ua/jobs/companies/mod-of-ukraine/vacancies/377296/",
  "location": "Київ",
  "company": "Міністерство оборони України",
  "date": "20 жовтня"
}
```

In `packages/web/dist/jobs.json`, when `cv_tags.json` is present, each vacancy also has:

| Field   | Description                                         |
| ------- | --------------------------------------------------- |
| `score` | CV match score (title tag = 2, description tag = 1) |
| `tags`  | CV tags found in the vacancy                        |

## Project structure

```
.
├── package.json                  # workspaces root; parse/build/rank/serve forward to packages/web
├── packages/
│   ├── parser/                   # @dou-jobs/parser on npm
│   │   ├── src/                  # list.js (listings), job.js (vacancy pages), http.js, text.js
│   │   ├── index.d.ts            # TypeScript types
│   │   └── test/                 # node:test tests with saved HTML fixtures
│   ├── cli/                      # dou-jobs on npm
│   │   ├── bin/cli.js            # the dou-jobs command
│   │   └── test/                 # CLI tests with a stubbed fetch
│   └── web/                      # the site (private)
│       ├── src/
│       │   ├── resources.js      # listings to scrape (the first one is used)
│       │   ├── parse.js          # parser → jobs.json
│       │   ├── rank.js           # CV tag ranking (used by build, and npm run rank)
│       │   ├── build.js          # builds dist/ from ui.html, jobs.json and the configs
│       │   └── ui.html           # the search page (one HTML file, no build step)
│       ├── test/                 # ranking tests
│       ├── cv_tags.json          # CV skill tags for ranking
│       ├── stack_filters.json    # stacks and libraries for the Stack filter
│       ├── jobs.json             # generated by npm run parse (git-ignored)
│       └── dist/                 # generated by npm run build (git-ignored)
├── openspec/specs/               # specs describing how each part behaves
└── .github/workflows/
    ├── pages.yml                 # daily scrape + deploy to GitHub Pages
    ├── publish.yml               # publishes @dou-jobs/parser to npm on an @dou-jobs/parser@* tag
    └── publish-cli.yml           # publishes dou-jobs to npm on a dou-jobs@* tag
```

## Automatic updates

The workflow runs:

- on every push to `main`
- every day at 06:00 UTC
- by hand, from the **Actions** tab ("Run workflow")

To run it in your own fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

## Releasing

The two npm packages are versioned and released separately, each by its own workflow. Both check that the tag matches the version in the package's `package.json`, run that package's tests, and publish through npm trusted publishing (with provenance, no npm token).

### `@dou-jobs/parser`

[`publish.yml`](.github/workflows/publish.yml) runs when an `@dou-jobs/parser@<version>` tag is pushed:

```bash
npm version patch -w @dou-jobs/parser --no-git-tag-version   # or minor / major
git commit -am "@dou-jobs/parser 0.1.1"
git tag "@dou-jobs/parser@0.1.1"   # quoted, so every shell keeps the @ and /
git push && git push --tags
```

The trusted publisher for `@dou-jobs/parser` on npm must name the repository `gebeto/dou-jobs` and the workflow `publish.yml`, otherwise the publish fails with an OIDC error.

### `dou-jobs`

[`publish-cli.yml`](.github/workflows/publish-cli.yml) runs when a `dou-jobs@<version>` tag is pushed:

```bash
npm version patch -w dou-jobs --no-git-tag-version   # or minor / major
git commit -am "dou-jobs 0.1.1"
git tag "dou-jobs@0.1.1"
git push && git push --tags
```

The trusted publisher for `dou-jobs` on npm must name the repository `gebeto/dou-jobs` and the workflow `publish-cli.yml`.

The CLI installs `@dou-jobs/parser` from npm, but CI tests it against the parser in this repo. So when a CLI release depends on new parser behavior, publish the parser first, bump the CLI's `@dou-jobs/parser` range if needed, and check that `npm view @dou-jobs/parser version` satisfies it before tagging the CLI.

The first version of each package may have to be published by hand (`npm publish -w <package> --access public`), because npm only lets you add a trusted publisher to a package that already exists.

Pushing a tag doesn't redeploy the site.

## Limitations

- The scraper reads DOU's HTML. If DOU redesigns the site, the scraper may stop working until it's updated.
- It waits 300 ms between requests to keep the load on DOU light.
- The vacancy data belongs to DOU and the companies that posted it. This project only makes it easier to search.

## License

[MIT](LICENSE)

## Contact

Made by [@gebeto](https://github.com/gebeto). Found a bug or have an idea? [Open an issue](https://github.com/gebeto/dou-jobs/issues).
