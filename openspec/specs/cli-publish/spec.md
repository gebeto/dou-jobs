# cli-publish Specification

## Purpose

Releases the `dou-jobs` command-line tool to npm as its own unscoped package from CI, so `npx dou-jobs` works and each published version is traceable to a tagged commit without a long-lived npm token.

## Requirements

### Requirement: Public CLI package contents
The CLI SHALL be published as the unscoped public package `dou-jobs`, which installs the `dou-jobs` executable and depends on `@dou-jobs/parser` for parsing. The tarball SHALL contain only the CLI entry point, `package.json`, README and LICENSE.

#### Scenario: Run without installing
- **WHEN** a user runs `npx dou-jobs --help` on a machine without the package
- **THEN** npm downloads `dou-jobs` and its `@dou-jobs/parser` dependency and the usage is printed

#### Scenario: Tarball contents
- **WHEN** `npm pack --dry-run -w packages/cli` is run
- **THEN** the listed files include no tests, test fixtures, parser source or web package files

### Requirement: CLI release trigger
The CLI publish workflow SHALL run only when a tag matching `dou-jobs@*` is pushed. Pushes to branches and other tags, including `@dou-jobs/parser@*`, SHALL NOT publish the CLI.

#### Scenario: Tagged CLI release
- **WHEN** the tag `dou-jobs@0.2.0` is pushed
- **THEN** the CLI publish workflow starts

#### Scenario: Parser tag
- **WHEN** the tag `@dou-jobs/parser@0.2.0` is pushed
- **THEN** the CLI publish workflow does not start

#### Scenario: Ordinary push
- **WHEN** a commit is pushed to `main` without a tag
- **THEN** the CLI is not published to npm

### Requirement: CLI tag matches package version
Before publishing, the workflow SHALL check that the version in the tag (after `dou-jobs@`) equals the `version` in the CLI's `package.json`, and fail without publishing when they differ.

#### Scenario: Version mismatch
- **WHEN** the tag is `dou-jobs@0.3.0` and the CLI package version is `0.2.0`
- **THEN** the workflow fails and nothing is published

### Requirement: CLI tests gate the release
The workflow SHALL install from the lockfile and run the CLI's tests before publishing, and SHALL NOT publish if they fail.

#### Scenario: Failing CLI test
- **WHEN** a CLI test fails in the publish run
- **THEN** the workflow fails and nothing is published

### Requirement: Tokenless CLI publishing with provenance
The CLI workflow SHALL authenticate to npm through trusted publishing (GitHub OIDC), with no npm token stored in the repository. Published versions SHALL carry a provenance attestation. The workflow SHALL request only read access to repository contents plus the ID token permission.

#### Scenario: Published CLI version
- **WHEN** a CLI release run succeeds
- **THEN** the new `dou-jobs` version appears on npm with a provenance attestation linking it to the workflow run and commit
