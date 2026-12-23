# scheduled-deploy Specification

## Purpose

Keeps the public site current without manual work by scraping, building and publishing to GitHub Pages on a schedule and on every change.

## Requirements

### Requirement: Deploy triggers
The deploy workflow SHALL run on every push to `main`, every day at 06:00 UTC, and on manual dispatch.

#### Scenario: Daily refresh
- **WHEN** it is 06:00 UTC
- **THEN** the workflow starts without any push

### Requirement: Fresh scrape on every deploy
Each run SHALL install dependencies from the lockfile on Node.js 22, scrape a fresh `jobs.json`, build `dist/`, and publish `dist/` to GitHub Pages. If any step fails, nothing SHALL be published by that run.

#### Scenario: Scrape fails
- **WHEN** the scrape step exits non-zero
- **THEN** the run fails and the live site keeps its previous version

### Requirement: Serialized deployments
Runs SHALL share one concurrency group so only one deploys at a time, and a new run SHALL NOT cancel one already in progress.

#### Scenario: Overlapping runs
- **WHEN** a push happens while the scheduled run is deploying
- **THEN** the new run waits for the running one to finish

### Requirement: Least-privilege permissions
The workflow SHALL request only read access to repository contents plus the Pages write and ID token permissions needed to deploy.

#### Scenario: Workflow permissions
- **WHEN** the workflow runs
- **THEN** it cannot push to the repository
