# Spec Delta

## MODIFIED Requirements

### Requirement: CV tag list
CV tags SHALL be read from `packages/web/cv_tags.json`, a JSON array of strings. Each tag SHALL be normalized: lowercased, `-` and `_` turned into spaces, whitespace collapsed and trimmed. Empty tags and duplicates after normalization SHALL be dropped.

#### Scenario: Hyphenated tag
- **WHEN** `cv_tags.json` contains `"ai-assisted development"`
- **THEN** it is matched and reported as `ai assisted development`

#### Scenario: Duplicate tags
- **WHEN** `cv_tags.json` contains both `"REST API"` and `"rest-api"`
- **THEN** only one tag `rest api` is used

### Requirement: Order by score
Ranked jobs SHALL be sorted by `score`, highest first. Jobs with the same score SHALL keep their original relative order.

#### Scenario: Ties
- **WHEN** two jobs have the same score
- **THEN** they appear in the same order as in `packages/web/jobs.json`

### Requirement: Ranking report CLI
`npm run rank [-- <N>]` SHALL rank `packages/web/jobs.json` with `packages/web/cv_tags.json` and print the top N jobs (default 20) as `<score>  <title> — <company>  [<tags>]`, then a line `<matched> / <total> jobs match at least one tag`. It SHALL not write any file.

#### Scenario: Custom limit
- **WHEN** the user runs `npm run rank -- 50` from the repository root
- **THEN** up to 50 jobs are printed, followed by the match summary line
