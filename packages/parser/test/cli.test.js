import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../bin/cli.js", import.meta.url));
const PRELOAD = fileURLToPath(new URL("./support/preload.js", import.meta.url));
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

/** Runs the CLI with fetch stubbed (no network) and a zero delay. */
function cli(args, stub = "deftech") {
  const r = spawnSync(process.execPath, ["--import", PRELOAD, CLI, ...args], {
    env: { ...process.env, DOU_STUB: stub },
    encoding: "utf8",
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const DEFTECH_VACANCY = "https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/";

test("list prints a pretty JSON array on stdout and progress on stderr", () => {
  const { code, stdout, stderr } = cli(["list", "https://deftech.dou.ua/jobs/"]);
  assert.equal(code, 0, stderr);
  const jobs = JSON.parse(stdout); // stdout is valid JSON on its own, like `| jq`
  assert.ok(Array.isArray(jobs));
  assert.equal(jobs.length, 4);
  assert.deepEqual(Object.keys(jobs[0]), ["title", "description", "link", "location", "company", "date"]);
  assert.equal(stdout, `${JSON.stringify(jobs, null, 2)}\n`);
  assert.equal(stderr, "loaded 2 / 5\nloaded 4 / 5\nloaded 5 / 5\n");
});

test("list --quiet writes nothing to stderr", () => {
  for (const flag of ["--quiet", "-q"]) {
    const { code, stdout, stderr } = cli(["list", "https://deftech.dou.ua/jobs", flag]);
    assert.equal(code, 0);
    assert.equal(stderr, "");
    assert.equal(JSON.parse(stdout).length, 4);
  }
});

test("job prints one pretty JSON object with a Markdown description", () => {
  const { code, stdout, stderr } = cli(["job", DEFTECH_VACANCY]);
  assert.equal(code, 0, stderr);
  assert.equal(stderr, "");
  const job = JSON.parse(stdout);
  assert.equal(stdout, `${JSON.stringify(job, null, 2)}\n`);
  assert.equal(job.title, "PCB Design Engineer");
  assert.match(job.description, /^- Проєктування/m);
});

test("HTTP error: empty stdout, error on stderr, exit 1", () => {
  const { code, stdout, stderr } = cli(["list", "https://deftech.dou.ua/jobs"], "server-error");
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.equal(stderr, "error: GET https://deftech.dou.ua/jobs/ failed: 500\n");
});

test("unsupported listing URL exits 1 with a clear error", () => {
  const { code, stdout, stderr } = cli(["list", "https://example.com/"], "none");
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.equal(stderr, "error: not a supported DOU listing: https://example.com/\n");
});

test("job on a page without a vacancy exits 1", () => {
  const { code, stdout, stderr } = cli(["job", "https://jobs.dou.ua/companies/gone/vacancies/1/"]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /^error: GET https:\/\/jobs\.dou\.ua\/companies\/gone\/vacancies\/1\/ failed: 404\n$/);
});

test("--help and -h print usage on stdout and exit 0", () => {
  for (const flag of ["--help", "-h"]) {
    const { code, stdout, stderr } = cli([flag], "none");
    assert.equal(code, 0);
    assert.equal(stderr, "");
    assert.match(stdout, /dou-parser list <listing-url>/);
    assert.match(stdout, /dou-parser job <vacancy-url>/);
  }
});

test("--version and -v print the package version and exit 0", () => {
  for (const flag of ["--version", "-v"]) {
    const { code, stdout } = cli([flag], "none");
    assert.equal(code, 0);
    assert.equal(stdout, `${version}\n`);
  }
});

for (const [name, args] of [
  ["no arguments", []],
  ["missing URL", ["list"]],
  ["unknown command", ["fetch", "https://deftech.dou.ua/jobs"]],
  ["unknown option", ["list", "https://deftech.dou.ua/jobs", "--nope"]],
  ["extra argument", ["job", DEFTECH_VACANCY, "more"]],
]) {
  test(`usage error (${name}) prints usage to stderr and exits 2`, () => {
    const { code, stdout, stderr } = cli(args, "none");
    assert.equal(code, 2);
    assert.equal(stdout, "");
    assert.match(stderr, /Usage:\n {2}dou-parser list/);
  });
}
