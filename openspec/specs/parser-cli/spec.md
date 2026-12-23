# parser-cli Specification

## Purpose

Lets anyone who installs `dou-parser` get DOU vacancies as JSON from the terminal, either a whole listing or one vacancy, so the output can be saved or piped into other tools.

## Requirements

### Requirement: Command
The package SHALL install an executable named `dou-parser` that runs on the Node.js versions the package supports, both when installed globally and through `npx dou-parser`.

#### Scenario: Run through npx
- **WHEN** the user runs `npx dou-parser --version`
- **THEN** the installed package version is printed and the exit status is 0

### Requirement: List command
`dou-parser list <listing-url>` SHALL scrape every vacancy of that listing (as defined by `job-scraping`) and print the vacancies as a pretty-printed JSON array (2-space indent) on stdout, followed by a newline.

#### Scenario: DefTech board
- **WHEN** the user runs `dou-parser list https://deftech.dou.ua/jobs/ > jobs.json`
- **THEN** `jobs.json` holds a valid JSON array of vacancies with the fields `title`, `description`, `link`, `location`, `company` and `date`

#### Scenario: Search listing
- **WHEN** the user runs `dou-parser list "https://jobs.dou.ua/vacancies/?search=react"`
- **THEN** stdout holds the vacancies of that search as a JSON array

### Requirement: Job command
`dou-parser job <vacancy-url>` SHALL parse that one vacancy (as defined by `job-detail-parsing`) and print it as a pretty-printed JSON object (2-space indent) on stdout, followed by a newline.

#### Scenario: Single vacancy
- **WHEN** the user runs `dou-parser job https://deftech.dou.ua/jobs/companies/x/vacancies/1/`
- **THEN** stdout holds one JSON object whose `description` is the vacancy text in Markdown

### Requirement: Stdout carries only JSON
On success, stdout SHALL hold nothing but the JSON result. Progress lines (`loaded <count> / <total>`) and all diagnostics SHALL go to stderr.

#### Scenario: Piping into a JSON tool
- **WHEN** the user runs `dou-parser list <url> | jq length`
- **THEN** `jq` receives valid JSON and the progress lines still appear in the terminal

### Requirement: Quiet mode
With `--quiet` (or `-q`), the CLI SHALL print no progress lines. Errors SHALL still be printed to stderr.

#### Scenario: Quiet list
- **WHEN** the user runs `dou-parser list <url> --quiet`
- **THEN** nothing is written to stderr unless the run fails

### Requirement: Failures
When parsing fails (unsupported URL, HTTP error, missing CSRF token, page without a vacancy), the CLI SHALL print `error: <message>` to stderr, print nothing to stdout, and exit with status 1.

#### Scenario: HTTP error
- **WHEN** the listing page returns status 500
- **THEN** stdout is empty, stderr shows `error:` followed by a message with the URL and status, and the exit status is 1

#### Scenario: Unsupported URL
- **WHEN** the user runs `dou-parser list https://example.com/`
- **THEN** the CLI exits with status 1 and an error saying the URL is not a supported DOU listing

### Requirement: Usage errors and help
`--help` (or `-h`) SHALL print usage for both commands and exit 0. `--version` (or `-v`) SHALL print the package version and exit 0. An unknown command or option, or a missing URL, SHALL print usage to stderr and exit with status 2.

#### Scenario: Missing URL
- **WHEN** the user runs `dou-parser list`
- **THEN** usage is printed to stderr and the exit status is 2

#### Scenario: No arguments
- **WHEN** the user runs `dou-parser` with no arguments
- **THEN** usage is printed to stderr and the exit status is 2
