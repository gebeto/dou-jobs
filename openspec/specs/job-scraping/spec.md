# job-scraping Specification

## Purpose

Collects every vacancy listed on the DOU DefTech job board, past the board's "load more" paging, into a single local `jobs.json` file that later steps build on.

## Requirements

### Requirement: Scrape source
The scraper SHALL read vacancies from the DOU DefTech job board (`https://deftech.dou.ua/jobs`). Other sources MAY be defined in configuration, but only the first configured source SHALL be scraped.

#### Scenario: Default run
- **WHEN** the user runs `npm run parse`
- **THEN** the scraper requests the DefTech jobs page and its "load more" endpoint, and no other source

### Requirement: Session handshake
The scraper SHALL load the board's first page, take the `csrftoken` cookie and the page's CSRF token, and send both on every follow-up "load more" request. All requests SHALL use a desktop browser User-Agent.

#### Scenario: CSRF token present
- **WHEN** the first page responds with a `csrftoken` cookie and a `CSRF_TOKEN` value in the HTML
- **THEN** the scraper sends that cookie and token on each "load more" request

#### Scenario: CSRF token missing
- **WHEN** the first page has no `csrftoken` cookie or no `CSRF_TOKEN` value
- **THEN** the scraper exits with a non-zero status and the error "CSRF token not found"

### Requirement: Load every vacancy
The scraper SHALL parse the vacancies on the first page, then keep requesting more, sending the number already loaded, until the board says there are no more. It SHALL wait 300 ms between "load more" requests.

#### Scenario: Paging until the end
- **WHEN** a "load more" response reports `last: true`
- **THEN** the scraper adds that batch and stops requesting

#### Scenario: Empty or error batch
- **WHEN** a "load more" response has an `error` or a zero/missing `num`
- **THEN** the scraper stops requesting without adding anything from that response

### Requirement: HTTP failures abort the run
The scraper SHALL treat a non-success HTTP status on any request as fatal: it SHALL print the error and exit with a non-zero status, without writing `jobs.json`.

#### Scenario: Board returns an error
- **WHEN** the first page or a "load more" request returns a non-2xx status
- **THEN** the process exits non-zero and the existing `jobs.json` is left unchanged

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
- **THEN** `jobs.json` contains it once

### Requirement: Output file and progress
The scraper SHALL write the vacancies as a pretty-printed UTF-8 JSON array to `jobs.json` in the project root. It SHALL print `loaded <count> / <total>` after each batch, where total comes from the page heading (or `?` if missing), and finish with `saved <N> jobs to jobs.json`.

#### Scenario: Successful run
- **WHEN** a scrape finishes without errors
- **THEN** `jobs.json` holds the deduplicated array and the last line printed is `saved <N> jobs to jobs.json`
