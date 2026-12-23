# @dou-jobs/web

The site at https://gebeto.github.io/dou-jobs/: a fast, searchable list of every vacancy on the [DOU DefTech job board](https://deftech.dou.ua/jobs/), updated every day. This package is private and not published to npm.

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

The site uses [`@dou-jobs/parser`](../parser/README.md) from this repo through the workspace link. The root `npm run parse`, `build`, `rank` and `serve` scripts forward to this package.

1. **Scrape** (`npm run parse`): [`src/parse.js`](src/parse.js) runs the parser on the first listing in [`src/resources.js`](src/resources.js). The parser opens the job board and keeps loading more vacancies until there are none left, the same as clicking "Більше вакансій" (More vacancies) by hand. It removes duplicates, and the step saves everything to `jobs.json`. While it runs, progress looks like `loaded 120 / 450`, and it finishes with `saved N jobs to jobs.json`. If any request fails, it exits with an error and leaves the old file alone.
2. **Build** (`npm run build`): [`src/build.js`](src/build.js) recreates the `dist/` folder with:
   - `index.html`: the search page, copied from [`src/ui.html`](src/ui.html)
   - `jobs.json`: the scraped jobs, ranked by [`cv_tags.json`](cv_tags.json) if it exists
   - `stack_filters.json`: copied from [`stack_filters.json`](stack_filters.json) if it exists

   The build stops with an error if `jobs.json` is missing, so run the scrape first.
3. **Publish**: the [`pages.yml`](../../.github/workflows/pages.yml) workflow runs the tests and both steps, then uploads `dist/` to GitHub Pages.

`npm run serve` previews `dist/` at http://localhost:3000.

## Ranking

[`cv_tags.json`](cv_tags.json) is a list of CV skill tags. At build time [`src/rank.js`](src/rank.js) checks each job's title and description for these tags (whole words only, case-insensitive) and adds `score` and `tags` to every job in `dist/jobs.json`. Each matched tag is worth 1 point, and a tag found in the title is worth 2. The page lists the best matches first.

```bash
npm run rank       # print the top 20 jobs from jobs.json (npm run rank -- 50 for more)
```

If `cv_tags.json` is missing, the build still runs and the jobs are left unranked.

## Stack filter

[`stack_filters.json`](stack_filters.json) defines the Stack row on the page. Each stack is a language or framework with its own keywords and a list of libraries:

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

## Output

`jobs.json` is the array that `parseList` returns. Its fields (`title`, `description`, `link`, `location`, `company`, `date`) are described in the [parser README](../parser/README.md#job-from-parselist).

In `dist/jobs.json`, when `cv_tags.json` is present, each vacancy also has:

| Field   | Description                                         |
| ------- | --------------------------------------------------- |
| `score` | CV match score (title tag = 2, description tag = 1) |
| `tags`  | CV tags found in the vacancy                        |

## Automatic updates

The [`pages.yml`](../../.github/workflows/pages.yml) workflow runs:

- on every push to `main`
- every day at 06:00 UTC
- by hand, from the **Actions** tab ("Run workflow")

To run it in your own fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

## Files

```
packages/web/
├── src/
│   ├── resources.js      # listings to scrape (the first one is used)
│   ├── parse.js          # parser → jobs.json
│   ├── rank.js           # CV tag ranking (used by build, and npm run rank)
│   ├── build.js          # builds dist/ from ui.html, jobs.json and the configs
│   └── ui.html           # the search page (one HTML file, no build step)
├── test/                 # ranking tests
├── cv_tags.json          # CV skill tags for ranking
├── stack_filters.json    # stacks and libraries for the Stack filter
├── jobs.json             # generated by npm run parse (git-ignored)
└── dist/                 # generated by npm run build (git-ignored)
```

## Limitations

- The scraper reads DOU's HTML. If DOU redesigns the site, the scraper may stop working until the parser is updated.
- The vacancy data belongs to DOU and the companies that posted it. This site only makes it easier to search.
