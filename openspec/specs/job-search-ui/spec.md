# job-search-ui Specification

## Purpose

The static job page: loads the published jobs, lists them, and lets visitors search all of them instantly with shareable, keyboard-friendly state.

## Requirements

### Requirement: Load published data
The page SHALL fetch `jobs.json` and `stack_filters.json` from its own folder and render once both have settled. If `jobs.json` fails to load, the result counter SHALL show `Failed to load jobs.json (<reason>)`. A missing or invalid `stack_filters.json` SHALL NOT block the page.

#### Scenario: Jobs data unavailable
- **WHEN** the `jobs.json` request returns a non-2xx status
- **THEN** the counter shows the failure message and no jobs are listed

#### Scenario: Before data arrives
- **WHEN** the page has loaded but data has not arrived yet
- **THEN** the counter shows `Loading…`

### Requirement: Job list order and content
The page SHALL list matching jobs in the order they appear in `jobs.json`, without re-sorting. Each item SHALL show the title linking to `link` in a new tab, then company · location · date, a description clamped to two lines, and when present a `▲ <score>` badge (only when score > 0) and the matched tags.

#### Scenario: Ranked job
- **WHEN** a job has `score: 3` and `tags: ["python", "django"]`
- **THEN** its item shows `▲ 3` and `# python, django`

#### Scenario: Nothing matches
- **WHEN** the active search and filters match no job
- **THEN** the list shows `No jobs match`

### Requirement: Multi-word text search
The search box SHALL split the query on whitespace into lowercase terms. A job SHALL match only if every term is a substring of its title, company, location, description or tags, ignoring case. Results SHALL update 150 ms after typing stops.

#### Scenario: Two words
- **WHEN** the query is `react kyiv`
- **THEN** only jobs containing both `react` and `kyiv` somewhere in those fields are listed

#### Scenario: Empty query
- **WHEN** the query is empty or only whitespace
- **THEN** search does not filter any job out

### Requirement: Result counter
The header SHALL show `<shown> of <total>`, numbers formatted in the `uk-UA` locale, after every render.

#### Scenario: Filtered results
- **WHEN** 12 of 450 jobs match
- **THEN** the counter shows `12 of 450`

### Requirement: Highlight matches
The page SHALL wrap each occurrence of every search term, ignoring case, in a `<mark>` in the title, company, location, description and tags. All job text SHALL be HTML-escaped before display; highlighting SHALL be applied to the escaped text.

#### Scenario: Highlighted term
- **WHEN** the query is `drone` and a title is `Drone Engineer`
- **THEN** `Drone` in that title is shown marked

#### Scenario: Markup in job text
- **WHEN** a description contains `<script>`
- **THEN** it is shown as literal text and not run

### Requirement: Keyboard shortcuts
Outside of text fields and without Ctrl/Cmd/Alt, `/` SHALL focus and select the search box. `Escape` SHALL clear a non-empty query and blur the search box, from anywhere including the search box. The `Esc` key cap next to the search box SHALL clear the query when clicked.

#### Scenario: Slash to search
- **WHEN** the user presses `/` while not typing in a field
- **THEN** the search box is focused with its text selected and `/` is not typed

#### Scenario: Escape while typing
- **WHEN** the user presses `Escape` in the search box with text in it
- **THEN** the query is cleared, the list resets, and the box loses focus

### Requirement: Shareable URL state
After every render, the page SHALL replace the URL hash, without adding history entries, with `q` (query), `loc` (location) and `stack` (comma-separated stack keys), each only when non-empty. With none set, the hash SHALL be removed. On load, the page SHALL restore these values from the hash.

#### Scenario: Opening a shared link
- **WHEN** a visitor opens `#q=react%20kyiv`
- **THEN** the search box contains `react kyiv` and the list is filtered by it

#### Scenario: Clearing everything
- **WHEN** query, location and stack are all cleared
- **THEN** the URL has no hash

### Requirement: Theme follows the system
The page SHALL use a dark color scheme when the system prefers dark and a light one otherwise.

#### Scenario: Dark system theme
- **WHEN** the visitor's system prefers a dark color scheme
- **THEN** the page renders with dark colors
