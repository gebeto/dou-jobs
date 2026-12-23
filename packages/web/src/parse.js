import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseList } from "@dou-jobs/parser";
import { resources } from "./resources.js";

const OUTPUT = join(import.meta.dirname, "..", "jobs.json");

try {
  const jobs = await parseList(resources[0].url, {
    onProgress: ({ count, total }) => console.error(`loaded ${count} / ${total}`),
  });
  writeFileSync(OUTPUT, JSON.stringify(jobs, null, 2), "utf8");
  console.error(`saved ${jobs.length} jobs to jobs.json`);
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exitCode = 1;
}
