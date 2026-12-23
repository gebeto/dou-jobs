# dou-jobs

Print [DOU](https://jobs.dou.ua/) vacancy listings and vacancy pages as JSON, from the terminal.

- Scrapes **every** vacancy of a listing, not just the first page: the [DefTech board](https://deftech.dou.ua/jobs/) or any [jobs.dou.ua search](https://jobs.dou.ua/vacancies/)
- Reads a single vacancy page, with its full text as Markdown
- No configuration, no browser

Requires Node.js 22 or newer.

## Install

```bash
npx dou-jobs --help        # run it without installing
npm install -g dou-jobs    # or install the `dou-jobs` command globally
```

## Usage

```bash
# every vacancy on the DefTech board
dou-jobs list https://deftech.dou.ua/jobs/ > jobs.json

# a jobs.dou.ua search (quote the URL in your shell)
dou-jobs list "https://jobs.dou.ua/vacancies/?search=react&descr=1" | jq length

# one vacancy, with its full description
dou-jobs job https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/
```

```
dou-jobs list <listing-url>     Print every vacancy of a DOU listing as a JSON array
dou-jobs job <vacancy-url>      Print one vacancy as a JSON object

Options:
  -q, --quiet     Do not print progress to stderr
  -h, --help      Show this help
  -v, --version   Show the version
```

- The result is printed to **stdout** as pretty-printed JSON, so you can redirect it or pipe it into `jq`.
- Progress (`loaded 40 / 1475`) and errors go to **stderr**. Use `-q` / `--quiet` to hide the progress.

Exit codes: `0` success, `1` parsing failed (unsupported URL, HTTP error, page changed), `2` wrong usage.

The output fields and the supported URLs are described in the [`@dou-jobs/parser` README](https://github.com/gebeto/dou-jobs/tree/main/packages/parser#output).

## Use from Node.js

The parsing is done by [`@dou-jobs/parser`](https://www.npmjs.com/package/@dou-jobs/parser). Install that package to call `parseList` and `parseJob` from your own code.

## Limitations

- It reads DOU's HTML. If DOU changes its pages, parsing fails until the parser is updated.
- It waits 300 ms between "load more" requests to keep the load on DOU light. There are no retries.
- The vacancy data belongs to DOU and the companies that posted it.

## License

[MIT](LICENSE). Source and issues: [github.com/gebeto/dou-jobs](https://github.com/gebeto/dou-jobs).
