# DOU DefTech Jobs

[![Deploy to GitHub Pages](https://github.com/gebeto/dou-jobs/actions/workflows/pages.yml/badge.svg)](https://github.com/gebeto/dou-jobs/actions/workflows/pages.yml)

A fast, searchable list of every vacancy on the [DOU DefTech job board](https://deftech.dou.ua/jobs/), updated every day.

**Why?** The DefTech board shows only a few vacancies at a time, so you keep clicking "Більше вакансій" (More vacancies), and you can't search across all of them. This project collects every vacancy into one JSON file and puts it on a simple page where you can search everything instantly.

👉 **Live site:** https://gebeto.github.io/dou-jobs/

The scraper is also published on npm, so you can turn any DOU listing or vacancy page into JSON:

```bash
npx dou-jobs list https://deftech.dou.ua/jobs > jobs.json
npx dou-jobs job https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/
```

## Packages

This repo is an npm workspaces monorepo:

| Package                                         | npm                | What it is                                                         |
| ----------------------------------------------- | ------------------ | ------------------------------------------------------------------ |
| [`packages/parser`](packages/parser/README.md)  | `@dou-jobs/parser` | Library: takes a DOU URL, returns JSON                             |
| [`packages/cli`](packages/cli/README.md)        | `dou-jobs`         | The `dou-jobs` command, a thin wrapper around the parser           |
| [`packages/web`](packages/web/README.md)        | private            | The site: scraping, CV ranking, stack filters and the search page  |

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

Specs describing how each part behaves live in [`openspec/specs`](openspec/specs).

## Releasing

See [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE)

## Contact

Made by [@gebeto](https://github.com/gebeto). Found a bug or have an idea? [Open an issue](https://github.com/gebeto/dou-jobs/issues).
