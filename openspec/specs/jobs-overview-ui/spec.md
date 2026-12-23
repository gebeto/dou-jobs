# jobs-overview-ui Specification

## Purpose

Gives visitors a quick summary of the whole job snapshot (size, spread, freshness, top employers) above the list, and a shortcut from a top employer to its jobs.

## Requirements

### Requirement: Snapshot stats
The page SHALL show, over all loaded jobs regardless of filters: Jobs (total), Companies (distinct non-empty companies), Cities (distinct locations), Remote (jobs with location `віддалено`), and a link to the source board. Numbers SHALL use the `uk-UA` locale.

#### Scenario: Stats after load
- **WHEN** jobs load
- **THEN** each stat shows its value, and filtering the list does not change them

### Requirement: Last updated date
When the `jobs.json` response has a valid `Last-Modified` header, the Updated stat SHALL show that date as day and short month in `uk-UA`. Otherwise it SHALL show `daily`.

#### Scenario: No header
- **WHEN** the response has no usable `Last-Modified` header
- **THEN** Updated shows `daily`

### Requirement: Top hiring companies panel
The page SHALL show the eight companies with the most jobs, most first, each with its job count and a bar scaled to the top company (at least one block), and a closing line `# <jobs> jobs across <companies> companies`.

#### Scenario: Company rows
- **WHEN** jobs load
- **THEN** the panel lists up to eight companies with counts and bars, longest bar for the top company

### Requirement: Search by company from the panel
Clicking a company row SHALL set the search query to that company name, re-filter the list, and smoothly scroll to the filters.

#### Scenario: Click a company
- **WHEN** the user clicks a company row
- **THEN** the search box contains that company name and the list is filtered by it
