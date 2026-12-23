# job-detail-parsing Specification

## Purpose

Reads one DOU vacancy page into a structured job detail record, with the full vacancy text as Markdown, for anyone who needs more than the short listing summary.

## Requirements

### Requirement: Supported vacancy URLs
The parser SHALL accept vacancy URLs of the form `https://<host>/.../companies/<company>/vacancies/<id>/` where host is `jobs.dou.ua` or `deftech.dou.ua`, with or without a query string or trailing slash. Any other URL SHALL be rejected with an error saying it is not a supported DOU vacancy URL, without making a request.

#### Scenario: DefTech vacancy
- **WHEN** the URL is `https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/`
- **THEN** the vacancy is fetched and parsed

#### Scenario: Listing URL given to the job parser
- **WHEN** the URL is `https://jobs.dou.ua/vacancies/?search=react`
- **THEN** parsing fails with the unsupported-URL error and no request is made

### Requirement: Job detail fields
A parsed vacancy SHALL have the fields `title`, `company`, `location`, `date`, `salary`, `link` and `description` (strings) and `badges` (array of strings). Text fields other than `description` SHALL be cleaned like listing fields: non-breaking spaces turned into spaces, whitespace collapsed and trimmed. A missing element SHALL give an empty string or an empty array.

#### Scenario: Vacancy without salary
- **WHEN** the vacancy page shows no salary
- **THEN** `salary` is an empty string

#### Scenario: Remote vacancy
- **WHEN** the page shows `за кордоном, віддалено` as the place
- **THEN** `location` is `за кордоном, віддалено`

### Requirement: Field contents are not mixed
`company` SHALL hold only the company name, without the "all company vacancies" link text. `date` SHALL hold only the publication date, without badge text. `badges` SHALL list each badge text shown next to the date, in page order. `link` SHALL be the requested URL without its query string, ending in `/`.

#### Scenario: DefTech vacancy with a badge
- **WHEN** the page shows the date `3 грудня 2026` followed by the badge `бронювання`
- **THEN** `date` is `3 грудня 2026` and `badges` is `["бронювання"]`

#### Scenario: Link with tracking parameters
- **WHEN** the URL is `https://jobs.dou.ua/companies/x/vacancies/1/?from=list`
- **THEN** `link` is `https://jobs.dou.ua/companies/x/vacancies/1/`

### Requirement: Markdown description
`description` SHALL be the vacancy body converted to Markdown: paragraphs separated by blank lines, bold text as `**...**`, list items as `- ` bullets, links as `[text](url)`. Headings SHALL use `#` style. The result SHALL be trimmed and SHALL NOT contain HTML tags or share buttons.

#### Scenario: Section with a bullet list
- **WHEN** the body has a bold `Чим ти будеш займатися:` followed by a list of duties
- **THEN** `description` contains `**Чим ти будеш займатися:**` followed by one `- ` line per duty

### Requirement: Page without a vacancy
When the page loads but has no vacancy title or body (removed or closed vacancy, unexpected layout), parsing SHALL fail with an error that names the URL instead of returning empty fields.

#### Scenario: Vacancy removed
- **WHEN** the vacancy URL returns a page without a vacancy body
- **THEN** parsing fails with an error that includes the URL

### Requirement: HTTP behaviour
The vacancy SHALL be fetched with one GET request using the same desktop browser User-Agent as listing scraping. A non-2xx status SHALL fail parsing with an error that includes the URL and the status.

#### Scenario: Not found
- **WHEN** the vacancy URL returns 404
- **THEN** parsing fails with an error that includes the URL and `404`
