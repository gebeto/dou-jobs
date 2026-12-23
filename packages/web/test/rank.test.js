import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadTags, matchTags, rankJobs } from "../src/rank.js";

const tagsFrom = (list) => {
  const file = join(mkdtempSync(join(tmpdir(), "cv-tags-")), "cv_tags.json");
  writeFileSync(file, JSON.stringify(list));
  return loadTags(file);
};
const job = (title, description = "", extra = {}) => ({ title, description, ...extra });

// --- CV tag list ---------------------------------------------------------

test("hyphenated tag is matched and reported normalized", () => {
  const tags = tagsFrom(["ai-assisted development"]);
  assert.deepEqual(tags.map((t) => t.tag), ["ai assisted development"]);
  assert.deepEqual(matchTags("Experience with AI-assisted development tools", tags), [
    "ai assisted development",
  ]);
});

test("duplicate tags after normalization are used once; empty tags dropped", () => {
  const tags = tagsFrom(["REST API", "rest-api", "  rest_api ", "", "   "]);
  assert.deepEqual(tags.map((t) => t.tag), ["rest api"]);
});

// --- Whole-word, case-insensitive matching -----------------------------

test("tag inside a longer word does not match", () => {
  assert.deepEqual(matchTags("quick prototype", tagsFrom(["ui"])), []);
});

test("tag next to punctuation matches, case-insensitively", () => {
  assert.deepEqual(matchTags("Senior (React/TypeScript)", tagsFrom(["react"])), ["react"]);
});

test("hyphen in job text matches a spaced tag", () => {
  assert.deepEqual(matchTags("Mobile dev, React-Native", tagsFrom(["react native"])), [
    "react native",
  ]);
});

test("Cyrillic letters count as word characters", () => {
  assert.deepEqual(matchTags("розробникjs", tagsFrom(["js"])), []);
  assert.deepEqual(matchTags("розробник js", tagsFrom(["js"])), ["js"]);
});

// --- Score and matched tags ------------------------------------------------

test("tag in title and description is listed once and scores 2 (title double-scoring)", () => {
  const [ranked] = rankJobs([job("Python Developer", "We use python daily")], tagsFrom(["python"]));
  assert.deepEqual(ranked.tags, ["python"]);
  assert.equal(ranked.score, 2);
});

test("title tags come first, then description tags, each sorted; description-only scores 1", () => {
  const tags = tagsFrom(["sql", "aws", "python", "django"]);
  const [ranked] = rankJobs([job("Python / Django engineer", "AWS and SQL")], tags);
  assert.deepEqual(ranked.tags, ["django", "python", "aws", "sql"]);
  assert.equal(ranked.score, 2 * 2 + 2 * 1);
});

test("no matches gives score 0 and empty tags, other fields kept", () => {
  const [ranked] = rankJobs([job("Cook", "Kitchen", { link: "l" })], tagsFrom(["python"]));
  assert.deepEqual(ranked, { title: "Cook", description: "Kitchen", link: "l", score: 0, tags: [] });
});

// --- Order by score ------------------------------------------------------------

test("sorted by score descending; ties keep their original order", () => {
  const tags = tagsFrom(["python", "go"]);
  const jobs = [
    job("A", "python"), // 1
    job("B", "nothing"), // 0
    job("C python", ""), // 2
    job("D", "go"), // 1
    job("E", "python go"), // 2
    job("F", ""), // 0
  ];
  assert.deepEqual(
    rankJobs(jobs, tags).map((j) => `${j.title}:${j.score}`),
    ["C python:2", "E:2", "A:1", "D:1", "B:0", "F:0"],
  );
});

// --- Ranking report CLI ---------------------------------------------------

test("rank CLI prints N lines plus the summary", (t) => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("../src/rank.js", import.meta.url)), "2"], {
    encoding: "utf8",
  });
  if (r.status !== 0 && /ENOENT.*jobs\.json/.test(r.stderr)) {
    t.skip("jobs.json not generated yet (run npm run parse)");
    return;
  }
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.trimEnd().split("\n");
  assert.equal(lines.length, 2 + 2); // 2 jobs, blank line, summary
  assert.match(lines.at(-1), /^\d+ \/ \d+ jobs match at least one tag$/);
});
