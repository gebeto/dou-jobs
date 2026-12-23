// Compile-only check of index.d.ts: `tsc -p test/tsconfig.json`.
import { parseList, parseJob, type Job, type JobDetail, type ParseListOptions } from "@dou-jobs/parser";

const options: ParseListOptions = {
  delayMs: 0,
  onProgress: ({ count, total }) => {
    const n: number = count;
    const t: number | "?" = total;
    void n, t;
  },
};

async function main() {
  const jobs: Job[] = await parseList("https://deftech.dou.ua/jobs", options);
  const titles: string[] = jobs.map((j) => j.title + j.link + j.company + j.location + j.date + j.description);
  const job: JobDetail = await parseJob(jobs[0].link);
  const badges: string[] = job.badges;
  const salary: string = job.salary;
  void titles, badges, salary;

  // @ts-expect-error options must be an object
  await parseList("https://deftech.dou.ua/jobs", 5);
  // @ts-expect-error parseJob takes a URL string
  await parseJob();
}
void main;
