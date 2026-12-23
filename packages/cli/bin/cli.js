#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { parseList, parseJob } from "@dou-jobs/parser";

const USAGE = `Usage:
  dou-jobs list <listing-url>     Print every vacancy of a DOU listing as a JSON array
  dou-jobs job <vacancy-url>      Print one vacancy as a JSON object

Listings: https://deftech.dou.ua/jobs, https://jobs.dou.ua/vacancies/?search=...
Vacancies: https://jobs.dou.ua/companies/<company>/vacancies/<id>/
           https://deftech.dou.ua/jobs/companies/<company>/vacancies/<id>/

Options:
  -q, --quiet     Do not print progress to stderr
  -h, --help      Show this help
  -v, --version   Show the version
`;

const usageError = (message) => {
  if (message) process.stderr.write(`error: ${message}\n\n`);
  process.stderr.write(USAGE);
  process.exit(2);
};

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      quiet: { type: "boolean", short: "q" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
} catch (err) {
  usageError(err.message);
}
const { values, positionals } = parsed;

if (values.help) {
  process.stdout.write(USAGE);
  process.exit(0);
}
if (values.version) {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  process.stdout.write(`${pkg.version}\n`);
  process.exit(0);
}

const [command, url, ...extra] = positionals;
if (!command) usageError();
if (command !== "list" && command !== "job") usageError(`unknown command: ${command}`);
if (!url) usageError(`missing URL for ${command}`);
if (extra.length) usageError(`unexpected argument: ${extra[0]}`);

const onProgress = values.quiet
  ? undefined
  : ({ count, total }) => process.stderr.write(`loaded ${count} / ${total}\n`);

try {
  const result = command === "list" ? await parseList(url, { onProgress }) : await parseJob(url);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} catch (err) {
  process.stderr.write(`error: ${err.message}\n`);
  process.exitCode = 1;
}
