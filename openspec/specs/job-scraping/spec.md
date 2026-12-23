# job-scraping Specification

## Purpose

Collects every vacancy listed on the DOU DefTech job board, past the board's "load more" paging, into a single local `jobs.json` file that later steps build on.

## Requirements

### Requirement: Scrape source
The scraper SHALL read vacancies from the DOU listing URL it is given. Supported listings are the DefTech board (`https://deftech.dou.ua/jobs`, with or without a trailing slash or query) and job searches on `https://jobs.dou.ua/vacancies/` with any query. Any other URL SHALL be rejected with an error saying it is not a supported DOU listing, without making a request.

#### Scenario: Default run
- **WHEN** the user runs `npm run parse`
- **THEN** the scraper requests the DefTech jobs page and its "load more" endpoint, and no other source

#### Scenario: Search listing
- **WHEN** the scraper is given `https://jobs.dou.ua/vacancies/?search=react%20python&descr=1`
- **THEN** it scrapes the vacancies of that search

#### Scenario: Unsupported URL
- **WHEN** the scraper is given `https://jobs.dou.ua/companies/x/`
- **THEN** it fails with the unsupported-listing error and makes no request

### Requirement: Session handshake
The scraper SHALL load the board's first page, take the `csrftoken` cookie and the page's CSRF token, and send both on every follow-up "load more" request. All requests SHALL use a desktop browser User-Agent.

#### Scenario: CSRF token present
- **WHEN** the first page responds with a `csrftoken` cookie and a `CSRF_TOKEN` value in the HTML
- **THEN** the scraper sends that cookie and token on each "load more" request

#### Scenario: CSRF token missing
- **WHEN** the first page has no `csrftoken` cookie or no `CSRF_TOKEN` value
- **THEN** scraping fails with the error "CSRF token not found", and a command running it exits with a non-zero status

### Requirement: Load every vacancy
The scraper SHALL parse the vacancies on the first page, then keep requesting more, sending the number already loaded, until the board says there are no more. It SHALL wait 300 ms between "load more" requests.

#### Scenario: Paging until the end
- **WHEN** a "load more" response reports `last: true`
- **THEN** the scraper adds that batch and stops requesting

#### Scenario: Empty or error batch
- **WHEN** a "load more" response has an `error` or a zero/missing `num`
- **THEN** the scraper stops requesting without adding anything from that response

### Requirement: HTTP failures abort the run
The scraper SHALL treat a non-success HTTP status on any request as fatal: scraping SHALL fail with an error that includes the URL and the status, and return no vacancies. A command running it SHALL print the error and exit with a non-zero status, without writing any output file.

#### Scenario: Board returns an error
- **WHEN** the first page or a "load more" request returns a non-2xx status
- **THEN** `npm run parse` exits non-zero and the existing `packages/web/jobs.json` is left unchanged

### Requirement: Vacancy fields
Each vacancy SHALL be saved with the fields `title`, `description`, `link`, `location`, `company` and `date`, all strings. Text SHALL have non-breaking spaces turned into spaces, whitespace runs collapsed and ends trimmed. `link` SHALL have its query string removed. A missing element SHALL give an empty string.

#### Scenario: Link with tracking parameters
- **WHEN** a vacancy's title link is `https://deftech.dou.ua/jobs/companies/x/vacancies/1/?from=list`
- **THEN** its `link` is saved as `https://deftech.dou.ua/jobs/companies/x/vacancies/1/`

#### Scenario: Remote vacancy without a city
- **WHEN** a vacancy has no city element
- **THEN** its `location` is an empty string

### Requirement: Deduplicate by link
The scraper SHALL keep one entry per `link`. When a link appears more than once, the entry SHALL stay in the position where it first appeared and hold the data from its last appearance.

#### Scenario: Same vacancy loaded twice
- **WHEN** two loaded vacancies share a `link`
- **THEN** the scraped result contains it once

### Requirement: Output file and progress
`npm run parse` SHALL scrape the first resource in the web package's resources list and write the vacancies as a pretty-printed UTF-8 JSON array to `packages/web/jobs.json`. Progress `loaded <count> / <total>` SHALL be reported after each batch to stderr, where total comes from the page heading (or `?` if missing). The step SHALL finish with `saved <N> jobs to jobs.json`.

#### Scenario: Successful run
- **WHEN** a scrape finishes without errors
- **THEN** `packages/web/jobs.json` holds the deduplicated array and the last line printed is `saved <N> jobs to jobs.json`

### Requirement: Derived "load more" endpoint
The "load more" endpoint SHALL be derived from the listing URL: the listing path with a trailing `/`, followed by `xhr-load/`, keeping the listing's query string. The `Referer` of each "load more" request SHALL be the listing URL.

#### Scenario: DefTech board
- **WHEN** the listing URL is `https://deftech.dou.ua/jobs`
- **THEN** "load more" requests go to `https://deftech.dou.ua/jobs/xhr-load/`

#### Scenario: Search with query
- **WHEN** the listing URL is `https://jobs.dou.ua/vacancies/?search=react&descr=1`
- **THEN** "load more" requests go to `https://jobs.dou.ua/vacancies/xhr-load/?search=react&descr=1`

### Requirement: Scraping writes nothing itself
Scraping a listing SHALL return the vacancies to its caller and SHALL NOT write files or print to stdout. Progress SHALL be reported only through a caller-supplied hook, so library users and the CLI decide where it goes.

#### Scenario: Library use
- **WHEN** a program scrapes a listing without passing a progress hook
- **THEN** it receives the vacancies and nothing is written to disk or printed
