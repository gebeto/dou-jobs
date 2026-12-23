# job-ranking Specification

## Purpose

Scores each vacancy by how well it matches the owner's CV skill tags, so the best-fitting jobs can be listed first and show which skills they matched.

## Requirements

### Requirement: CV tag list
CV tags SHALL be read from `packages/web/cv_tags.json`, a JSON array of strings. Each tag SHALL be normalized: lowercased, `-` and `_` turned into spaces, whitespace collapsed and trimmed. Empty tags and duplicates after normalization SHALL be dropped.

#### Scenario: Hyphenated tag
- **WHEN** `cv_tags.json` contains `"ai-assisted development"`
- **THEN** it is matched and reported as `ai assisted development`

#### Scenario: Duplicate tags
- **WHEN** `cv_tags.json` contains both `"REST API"` and `"rest-api"`
- **THEN** only one tag `rest api` is used

### Requirement: Whole-word, case-insensitive matching
A tag SHALL match a text when it appears in the normalized text (same normalization as tags) without a letter or digit directly before or after it, in any script. Matching SHALL ignore case.

#### Scenario: Tag inside a longer word
- **WHEN** the tag is `ui` and the text is `quick prototype`
- **THEN** `ui` does not match

#### Scenario: Tag next to punctuation
- **WHEN** the tag is `react` and the text is `Senior (React/TypeScript)`
- **THEN** `react` matches

#### Scenario: Hyphen in job text
- **WHEN** the tag is `react native` and the text contains `React-Native`
- **THEN** `react native` matches

### Requirement: Score and matched tags
Each job SHALL get `tags`: the tags found in its title (sorted alphabetically), then those found only in its description (sorted alphabetically). Each job SHALL get `score`: the number of matched tags plus the number found in the title, so a title match counts 2 and a description-only match counts 1.

#### Scenario: Tag in title and description
- **WHEN** `python` appears in both the title and the description
- **THEN** `python` is listed once in `tags` and adds 2 to `score`

#### Scenario: No matches
- **WHEN** no tag matches a job
- **THEN** the job has `score: 0` and `tags: []`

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
