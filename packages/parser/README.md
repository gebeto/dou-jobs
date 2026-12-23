# @dou-jobs/parser

Parse [DOU](https://jobs.dou.ua/) vacancy listings and vacancy pages into plain JSON, from the terminal or from Node.js.

- Scrapes **every** vacancy of a listing, not just the first page: the [DefTech board](https://deftech.dou.ua/jobs/) or any [jobs.dou.ua search](https://jobs.dou.ua/vacancies/)
- Reads a single vacancy page, with its full text as Markdown
- No configuration, no browser, two small dependencies

Requires Node.js 22 or newer.

## Install

```bash
npm install @dou-jobs/parser        # as a library
npm install -g @dou-jobs/parser     # as a command: gives you `dou-jobs`
npx @dou-jobs/parser --help         # or run it without installing
```

The package and the command have different names: the package is `@dou-jobs/parser`, the command it installs is `dou-jobs`. So `npx dou-jobs` does not work, because npx would look for a package called `dou-jobs`. Use `npx @dou-jobs/parser ...`, or the explicit form `npx -p @dou-jobs/parser dou-jobs ...`.

## CLI

```bash
# every vacancy on the DefTech board
dou-jobs list https://deftech.dou.ua/jobs/ > jobs.json

# a jobs.dou.ua search (quote the URL in your shell)
dou-jobs list "https://jobs.dou.ua/vacancies/?search=react&descr=1" | jq length

# one vacancy, with its full description
dou-jobs job https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/
```

- The result is printed to **stdout** as pretty-printed JSON, so you can redirect it or pipe it into `jq`.
- Progress (`loaded 40 / 1475`) and errors go to **stderr**. Use `-q` / `--quiet` to hide the progress.
- `-h` / `--help` prints usage, `-v` / `--version` prints the version.

Exit codes: `0` success, `1` parsing failed (unsupported URL, HTTP error, page changed), `2` wrong usage.

## API

The package is ESM only and ships TypeScript types.

```js
import { parseList, parseJob } from "@dou-jobs/parser";

const jobs = await parseList("https://deftech.dou.ua/jobs", {
  onProgress: ({ count, total }) => console.error(`loaded ${count} / ${total}`),
});
console.log(jobs.length, jobs[0]);

const job = await parseJob(jobs[0].link);
console.log(job.description); // Markdown
```

### `parseList(url, options?) → Promise<Job[]>`

Scrapes every vacancy of a listing and returns them deduplicated by `link`, in page order.

Supported `url`s:

- `https://deftech.dou.ua/jobs` (with or without a trailing slash)
- `https://jobs.dou.ua/vacancies/` with any query, e.g. `?search=react&city=Київ`

Options:

| Option       | Default | Description                                                                  |
| ------------ | ------- | ---------------------------------------------------------------------------- |
| `onProgress` | none    | Called with `{ count, total }` after each batch. `total` is `"?"` if unknown |
| `delayMs`    | `300`   | Pause between "load more" requests, in milliseconds                          |

`parseList` writes nothing to disk or stdout.

### `parseJob(url) → Promise<JobDetail>`

Fetches one vacancy page. `url` is `https://jobs.dou.ua/companies/<company>/vacancies/<id>/` or `https://deftech.dou.ua/jobs/companies/<company>/vacancies/<id>/`; a query string is ignored.

### Errors

Both functions reject with an `Error` whose message says what went wrong:

- `not a supported DOU listing: <url>` / `not a supported DOU vacancy URL: <url>` (no request is made)
- `GET <url> failed: 404` / `POST <url> failed: 500` for any non-2xx response
- `CSRF token not found` when the listing page doesn't look as expected
- `no vacancy found at <url>` when a vacancy page has no title or body (closed or removed vacancy)

## Output

### `Job` (from `list`)

| Field         | Description                                          |
| ------------- | ---------------------------------------------------- |
| `title`       | Job title                                            |
| `description` | Short description from the listing                   |
| `link`        | Vacancy URL, without the query string                |
| `location`    | City or cities, empty when none is shown             |
| `company`     | Hiring company                                       |
| `date`        | Publication date as shown on DOU, e.g. `20 жовтня`   |

### `JobDetail` (from `job`)

| Field         | Description                                                    |
| ------------- | -------------------------------------------------------------- |
| `title`       | Job title                                                      |
| `company`     | Company name                                                   |
| `location`    | Place, e.g. `Київ` or `за кордоном, віддалено`                 |
| `date`        | Publication date, e.g. `3 грудня 2026`                         |
| `badges`      | Badges next to the date, e.g. `["бронювання"]`                 |
| `salary`      | Salary as shown, or `""`                                       |
| `link`        | Vacancy URL without the query string, ending in `/`            |
| `description` | Full vacancy text as Markdown (`**bold**`, `- ` lists, links)  |

Example:

```json
{
  "title": "PCB Design Engineer",
  "company": "Wild Hornets Company",
  "location": "Київ",
  "date": "3 грудня 2026",
  "badges": ["бронювання"],
  "salary": "",
  "link": "https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/",
  "description": "**Дикі Шершні (Wild Hornets)** — українська miltech-компанія…\n\n**Чим ти будеш займатися:**\n\n- Проєктування, компонування та трасування друкованих плат у EasyEDA.\n- …"
}
```

## Limitations

- It reads DOU's HTML. If DOU changes its pages, parsing fails with one of the errors above until the package is updated.
- It waits 300 ms between "load more" requests to keep the load on DOU light. There are no retries.
- Only DOU job listings and vacancy pages are supported.
- The vacancy data belongs to DOU and the companies that posted it.

## License

[MIT](LICENSE). Source and issues: [github.com/gebeto/dou-jobs](https://github.com/gebeto/dou-jobs).
