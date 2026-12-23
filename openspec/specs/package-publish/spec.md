# package-publish Specification

## Purpose

Releases the parser to npm as the public `dou-parser` package from CI, so each published version is traceable to a tagged commit and needs no long-lived npm token.

## Requirements

### Requirement: Public package contents
The parser SHALL be published as the unscoped public package `dou-parser`. It SHALL be an ES module package exposing `parseList` and `parseJob` from its main entry, with TypeScript type definitions for both and for the job records, and the `dou-parser` executable. The tarball SHALL contain only the runtime source, CLI, type definitions, README and LICENSE.

#### Scenario: Import from an ES module
- **WHEN** a project runs `import { parseList, parseJob } from "dou-parser"`
- **THEN** both are functions, and TypeScript users see their parameter and return types

#### Scenario: Tarball contents
- **WHEN** `npm pack --dry-run -w packages/parser` is run
- **THEN** the listed files include no tests, test fixtures or web package files

### Requirement: Release trigger
The publish workflow SHALL run only when a tag matching `parser-v*` is pushed. Pushes to branches and other tags SHALL NOT publish.

#### Scenario: Tagged release
- **WHEN** the tag `parser-v1.2.0` is pushed
- **THEN** the publish workflow starts

#### Scenario: Ordinary push
- **WHEN** a commit is pushed to `main` without a tag
- **THEN** nothing is published to npm

### Requirement: Tag matches package version
Before publishing, the workflow SHALL check that the version in the tag (after `parser-v`) equals the `version` in the parser's `package.json`, and fail without publishing when they differ.

#### Scenario: Version mismatch
- **WHEN** the tag is `parser-v1.3.0` and the package version is `1.2.0`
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
