# DOU DefTech Jobs

[![Deploy to GitHub Pages](https://github.com/gebeto/dou-parser/actions/workflows/pages.yml/badge.svg)](https://github.com/gebeto/dou-parser/actions/workflows/pages.yml)

A fast, searchable list of every vacancy on the [DOU DefTech job board](https://deftech.dou.ua/jobs/), updated every day.

**Why?** The DefTech board shows only a few vacancies at a time, so you keep clicking "Більше вакансій" (More vacancies), and you can't search across all of them. This project collects every vacancy into one JSON file and puts it on a simple page where you can search everything instantly.

👉 **Live site:** https://gebeto.github.io/dou-parser/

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
- Links you can share keep the search, city and stack: https://gebeto.github.io/dou-parser/#q=react%20kyiv&loc=Київ&stack=python
- Dark mode follows your system setting
- Refreshes itself every day through GitHub Actions

## How it works

1. **Scrape** (`npm run parse`): [`src/parse.js`](src/parse.js) opens the job board and keeps loading more vacancies until there are none left, the same as clicking "More vacancies" by hand. It removes duplicates and saves everything to `jobs.json`.
2. **Build** (`npm run build`): [`src/build.js`](src/build.js) recreates the `dist/` folder with:
   - `index.html`: the search page, copied from [`src/ui.html`](src/ui.html)
   - `jobs.json`: the scraped jobs, ranked by [`cv_tags.json`](cv_tags.json) if it exists
   - `stack_filters.json`: copied from [`stack_filters.json`](stack_filters.json) if it exists

   The build stops with an error if `jobs.json` is missing, so run the scrape first.
3. **Publish**: a [GitHub Actions workflow](.github/workflows/pages.yml) runs both steps and uploads `dist/` to GitHub Pages.

## Ranking

`cv_tags.json` is a list of CV skill tags. At build time [`src/rank.js`](src/rank.js) checks each job's title and description for these tags (whole words only, case-insensitive) and adds `score` and `tags` to every job in `dist/jobs.json`. Each matched tag is worth 1 point, and a tag found in the title is worth 2. The page lists the best matches first.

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

## Requirements

- [Node.js](https://nodejs.org/) 20 or newer (22 recommended)
- npm (comes with Node.js)

## Getting started

```bash
git clone https://github.com/gebeto/dou-parser.git
cd dou-parser
npm install

npm run parse    # scrape all vacancies into jobs.json
npm run build    # build the site into dist/
npm run serve    # preview at http://localhost:3000
npm run rank     # optional: print the best CV matches in the terminal
```

While it scrapes, the progress looks like `loaded 120 / 450`. It finishes with `saved N jobs to jobs.json`.

## Output format

`jobs.json` is a list of vacancies. Each vacancy has these fields:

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

In `dist/jobs.json`, when `cv_tags.json` is present, each vacancy also has:

| Field   | Description                                         |
| ------- | --------------------------------------------------- |
| `score` | CV match score (title tag = 2, description tag = 1) |
| `tags`  | CV tags found in the vacancy                        |

## Project structure

```
.
├── src/
│   ├── parse.js                # scraper: deftech.dou.ua → jobs.json
│   ├── rank.js                 # CV tag ranking (used by build, and npm run rank)
│   ├── build.js                # builds dist/ from ui.html, jobs.json and the configs
│   └── ui.html                 # the search page (one HTML file, no build step)
├── cv_tags.json                # CV skill tags for ranking
├── stack_filters.json          # stacks and libraries for the Stack filter
├── openspec/specs/             # specs describing how each part behaves
├── .github/workflows/pages.yml # daily scrape + deploy to GitHub Pages
├── jobs.json                   # generated by npm run parse (git-ignored)
└── dist/                       # generated by npm run build (git-ignored)
```

## Automatic updates

The workflow runs:

- on every push to `main`
- every day at 06:00 UTC
- by hand, from the **Actions** tab ("Run workflow")

To run it in your own fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

## Limitations

- The scraper reads DOU's HTML. If DOU redesigns the site, the scraper may stop working until it's updated.
- It waits 300 ms between requests to keep the load on DOU light.
- The vacancy data belongs to DOU and the companies that posted it. This project only makes it easier to search.

## License

[MIT](LICENSE)

## Contact

Made by [@gebeto](https://github.com/gebeto). Found a bug or have an idea? [Open an issue](https://github.com/gebeto/dou-parser/issues).
