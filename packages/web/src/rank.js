import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(import.meta.dirname, "..");
export const TAGS_FILE = path.join(ROOT, "cv_tags.json");
const JOBS_FILE = path.join(ROOT, "jobs.json");

const normalize = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Returns [{ tag, re }] with duplicates (after normalization) removed.
export function loadTags(file = TAGS_FILE) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const tags = [...new Set(raw.map(normalize).filter(Boolean))];
  return tags.map((tag) => ({
    tag,
    // Tag must not be glued to other letters/digits: "ui" won't match "quick".
    re: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(tag)}(?![\\p{L}\\p{N}])`, "iu"),
  }));
}

export function matchTags(text, tags) {
  const hay = normalize(text);
  if (!hay) return [];
  return tags.filter(({ re }) => re.test(hay)).map(({ tag }) => tag);
}

export function rankJobs(jobs, tags) {
  return jobs
    .map((job) => {
      const titleTags = matchTags(job.title, tags).sort();
      const descTags = matchTags(job.description, tags)
        .filter((t) => !titleTags.includes(t))
        .sort();
      const matched = [...titleTags, ...descTags];
      // Each distinct tag = 1 point; title hits count double.
      return { ...job, score: matched.length + titleTags.length, tags: matched };
    })
    .sort((a, b) => b.score - a.score);
}

// Run as a script (npm run rank), not when imported by build.js.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const jobs = JSON.parse(fs.readFileSync(JOBS_FILE, "utf8"));
  const ranked = rankJobs(jobs, loadTags());
  const limit = Number(process.argv[2]) || 20;
  for (const j of ranked.slice(0, limit)) {
    console.log(`${String(j.score).padStart(3)}  ${j.title} — ${j.company}  [${j.tags.join(", ")}]`);
  }
  const matched = ranked.filter((j) => j.score > 0).length;
  console.log(`\n${matched} / ${ranked.length} jobs match at least one tag`);
}
