# Releasing

The two npm packages are versioned and released separately, each by its own workflow. Both check that the tag matches the version in the package's `package.json`, run that package's tests, and publish through npm trusted publishing (with provenance, no npm token).

## `@dou-jobs/parser`

[`publish.yml`](.github/workflows/publish.yml) runs when an `@dou-jobs/parser@<version>` tag is pushed:

```bash
npm version patch -w @dou-jobs/parser --no-git-tag-version   # or minor / major
git commit -am "@dou-jobs/parser 0.1.1"
git tag "@dou-jobs/parser@0.1.1"   # quoted, so every shell keeps the @ and /
git push && git push --tags
```

The trusted publisher for `@dou-jobs/parser` on npm must name the repository `gebeto/dou-jobs` and the workflow `publish.yml`, otherwise the publish fails with an OIDC error.

## `dou-jobs`

[`publish-cli.yml`](.github/workflows/publish-cli.yml) runs when a `dou-jobs@<version>` tag is pushed:

```bash
npm version patch -w dou-jobs --no-git-tag-version   # or minor / major
git commit -am "dou-jobs 0.1.1"
git tag "dou-jobs@0.1.1"
git push && git push --tags
```

The trusted publisher for `dou-jobs` on npm must name the repository `gebeto/dou-jobs` and the workflow `publish-cli.yml`.

The CLI installs `@dou-jobs/parser` from npm, but CI tests it against the parser in this repo. So when a CLI release depends on new parser behavior, publish the parser first, bump the CLI's `@dou-jobs/parser` range if needed, and check that `npm view @dou-jobs/parser version` satisfies it before tagging the CLI.

## First release

The first version of each package may have to be published by hand (`npm publish -w <package> --access public`), because npm only lets you add a trusted publisher to a package that already exists.

## The site

Pushing a tag doesn't redeploy the site. The site deploys from `main` and on its daily schedule, see the [web README](packages/web/README.md#automatic-updates).
