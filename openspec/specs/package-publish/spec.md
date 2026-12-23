# package-publish Specification

## Purpose

Releases the parser to npm as the public `@dou-jobs/parser` package from CI, so each published version is traceable to a tagged commit and needs no long-lived npm token.

## Requirements

### Requirement: Public package contents
The parser SHALL be published as the scoped public package `@dou-jobs/parser`, with public access. It SHALL be an ES module package exposing `parseList` and `parseJob` from its main entry, with TypeScript type definitions for both and for the job records. It SHALL NOT declare any executable. The tarball SHALL contain only the runtime source, type definitions, README and LICENSE.

#### Scenario: Import from an ES module
- **WHEN** a project runs `import { parseList, parseJob } from "@dou-jobs/parser"`
- **THEN** both are functions, and TypeScript users see their parameter and return types

#### Scenario: Tarball contents
- **WHEN** `npm pack --dry-run -w packages/parser` is run
- **THEN** the listed files include no tests, test fixtures, CLI files or web package files

#### Scenario: No executable
- **WHEN** the parser's `package.json` is inspected
- **THEN** it has no `bin` field

#### Scenario: Public scoped package
- **WHEN** a release run publishes a version
- **THEN** the version is publicly installable with `npm install @dou-jobs/parser` without npm authentication

### Requirement: Release trigger
The publish workflow SHALL run only when a tag matching `@dou-jobs/parser@*` is pushed. Pushes to branches and other tags SHALL NOT publish.

#### Scenario: Tagged release
- **WHEN** the tag `@dou-jobs/parser@1.2.0` is pushed
- **THEN** the publish workflow starts

#### Scenario: Ordinary push
- **WHEN** a commit is pushed to `main` without a tag
- **THEN** nothing is published to npm

#### Scenario: Old tag format
- **WHEN** the tag `parser-v1.2.0` is pushed
- **THEN** the publish workflow does not start and nothing is published

### Requirement: Tag matches package version
Before publishing, the workflow SHALL check that the version in the tag (after `@dou-jobs/parser@`) equals the `version` in the parser's `package.json`, and fail without publishing when they differ.

#### Scenario: Version mismatch
- **WHEN** the tag is `@dou-jobs/parser@1.3.0` and the package version is `1.2.0`
- **THEN** the workflow fails and nothing is published

### Requirement: Tests gate the release
The workflow SHALL install from the lockfile and run the parser's tests before publishing, and SHALL NOT publish if they fail.

#### Scenario: Failing test
- **WHEN** a parser test fails in the publish run
- **THEN** the workflow fails and nothing is published

### Requirement: Tokenless publishing with provenance
The workflow SHALL authenticate to npm through trusted publishing (GitHub OIDC), with no npm token stored in the repository. Published versions SHALL carry a provenance attestation. The workflow SHALL request only read access to repository contents plus the ID token permission.

#### Scenario: Published version
- **WHEN** a release run succeeds
- **THEN** the new version appears on npm with a provenance attestation linking it to the workflow run and commit
