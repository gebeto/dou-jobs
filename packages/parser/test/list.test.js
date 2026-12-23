import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { listingEndpoints, parseList } from "../src/list.js";
import { USER_AGENT } from "../src/http.js";
import {
  stubFetch,
  deftechRoutes,
  html,
  json,
  DEFTECH,
  DEFTECH_XHR,
  CSRF_COOKIE,
} from "./support/fetch-stub.js";
import { readFileSync, mkdtempSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const listingHtml = readFileSync(new URL("./fixtures/listing.html", import.meta.url), "utf8");

let stub;
afterEach(() => stub?.restore());
const run = (routes, url = "https://deftech.dou.ua/jobs", opts = {}) => {
  stub = stubFetch(routes);
  return parseList(url, { delayMs: 0, ...opts });
};

// --- URL checks and endpoint derivation ---------------------------------

test("DefTech board without a trailing slash", () => {
  assert.deepEqual(listingEndpoints("https://deftech.dou.ua/jobs"), {
    listing: "https://deftech.dou.ua/jobs/",
    xhr: "https://deftech.dou.ua/jobs/xhr-load/",
  });
});

test("DefTech board with a trailing slash", () => {
  assert.deepEqual(listingEndpoints("https://deftech.dou.ua/jobs/"), {
    listing: "https://deftech.dou.ua/jobs/",
    xhr: "https://deftech.dou.ua/jobs/xhr-load/",
  });
});

test("search URL keeps its query on the load-more endpoint", () => {
  assert.deepEqual(
    listingEndpoints("https://jobs.dou.ua/vacancies/?search=react&descr=1"),
    {
      listing: "https://jobs.dou.ua/vacancies/?search=react&descr=1",
      xhr: "https://jobs.dou.ua/vacancies/xhr-load/?search=react&descr=1",
    },
  );
  assert.equal(
    listingEndpoints("https://jobs.dou.ua/vacancies/?search=react%20python&descr=1").xhr,
    "https://jobs.dou.ua/vacancies/xhr-load/?search=react%20python&descr=1",
  );
});

for (const url of [
  "https://jobs.dou.ua/companies/x/",
  "https://example.com/",
  "https://deftech.dou.ua/jobs/companies/x/vacancies/1/",
  "not a url",
  "ftp://jobs.dou.ua/vacancies/",
]) {
  test(`unsupported listing ${url} fails without a request`, async () => {
    await assert.rejects(run({}, url), {
      message: `not a supported DOU listing: ${url}`,
    });
    assert.equal(stub.calls.length, 0);
  });
}

// --- scraping ----------------------------------------------------------

test("scrapes all batches, sends the handshake and dedupes by link", async () => {
  const progress = [];
  const jobs = await run(deftechRoutes(), "https://deftech.dou.ua/jobs", {
    onProgress: (p) => progress.push(p),
  });

  assert.deepEqual(
    jobs.map((j) => j.link),
    [
      "https://deftech.dou.ua/jobs/companies/everstar/vacancies/383613/",
      "https://deftech.dou.ua/jobs/companies/mod-of-ukraine/vacancies/381422/",
      "https://deftech.dou.ua/jobs/companies/wild-hornets/vacancies/500001/",
      "https://deftech.dou.ua/jobs/companies/skyfall/vacancies/500002/",
    ],
  );
  // Duplicate keeps first position, holds data from the last appearance.
  assert.equal(jobs[1].title, "Senior Technical Writer");
  assert.equal(jobs[1].location, "Львів");

  assert.deepEqual(jobs[0], {
    title: "Talent Sourcing Lead",
    description: "Ми — EVERSTAR, перша рекрутингова агенція в MilTech.",
    link: "https://deftech.dou.ua/jobs/companies/everstar/vacancies/383613/",
    location: "Київ",
    company: "Everstar",
    date: "23 грудня",
  });

  assert.deepEqual(progress, [
    { count: 2, total: 5 },
    { count: 4, total: 5 },
    { count: 5, total: 5 },
  ]);

  const [first, ...posts] = stub.calls;
  assert.equal(first.method, "GET");
  assert.equal(first.url, DEFTECH);
  assert.equal(first.headers.get("user-agent"), USER_AGENT);
  assert.equal(posts.length, 2, "stops after last: true");
  for (const [i, p] of posts.entries()) {
    assert.equal(p.method, "POST");
    assert.equal(p.url, DEFTECH_XHR);
    assert.equal(p.headers.get("user-agent"), USER_AGENT);
    assert.equal(p.headers.get("cookie"), "csrftoken=cookie123");
    assert.equal(p.headers.get("referer"), DEFTECH);
    assert.equal(p.headers.get("x-requested-with"), "XMLHttpRequest");
    const body = new URLSearchParams(p.body);
    assert.equal(body.get("csrfmiddlewaretoken"), "tok123");
    assert.equal(body.get("count"), ["2", "4"][i]);
  }
});

test("missing city gives an empty location; whitespace is cleaned", async () => {
  const jobs = await run({
    [`GET ${DEFTECH}`]: () => html(listingHtml, { cookies: [CSRF_COOKIE] }),
    [`POST ${DEFTECH_XHR}`]: () => json({ num: 0 }),
  });
  assert.equal(jobs[1].location, "");
  assert.equal(
    jobs[1].description,
    "Шукаємо Technical Writer для створення технічної документації.",
  );
});

test("link query string is stripped", async () => {
  const jobs = await run(deftechRoutes());
  for (const j of jobs) assert.ok(!j.link.includes("?"), j.link);
});

test("rows outside the vacancy list on the first page are ignored", async () => {
  const jobs = await run(deftechRoutes());
  assert.ok(!jobs.some((j) => j.title === "Outside"));
});

test("an error batch stops paging", async () => {
  const jobs = await run({
    [`GET ${DEFTECH}`]: () => html(listingHtml, { cookies: [CSRF_COOKIE] }),
    [`POST ${DEFTECH_XHR}`]: () => json({ error: "bad", num: 3, html: "" }),
  });
  assert.equal(jobs.length, 2);
  assert.equal(stub.calls.length, 2);
});

test("a zero-num batch stops paging", async () => {
  const jobs = await run({
    [`GET ${DEFTECH}`]: () => html(listingHtml, { cookies: [CSRF_COOKIE] }),
    [`POST ${DEFTECH_XHR}`]: () => json({ num: 0, html: "", last: false }),
  });
  assert.equal(jobs.length, 2);
  assert.equal(stub.calls.length, 2);
});

test("missing csrftoken cookie fails with CSRF token not found", async () => {
  await assert.rejects(
    run({ [`GET ${DEFTECH}`]: () => html(listingHtml) }),
    { message: "CSRF token not found" },
  );
  assert.equal(stub.calls.length, 1);
});

test("missing CSRF_TOKEN in the page fails with CSRF token not found", async () => {
  await assert.rejects(
    run({
      [`GET ${DEFTECH}`]: () =>
        html(listingHtml.replace(/CSRF_TOKEN = "[^"]+"/, ""), { cookies: [CSRF_COOKIE] }),
    }),
    { message: "CSRF token not found" },
  );
});

test("non-2xx on the first page fails with the URL and status", async () => {
  await assert.rejects(run({ [`GET ${DEFTECH}`]: () => html("x", { status: 500 }) }), {
    message: `GET ${DEFTECH} failed: 500`,
  });
});

test("non-2xx on load more fails with the URL and status", async () => {
  await assert.rejects(
    run({
      [`GET ${DEFTECH}`]: () => html(listingHtml, { cookies: [CSRF_COOKIE] }),
      [`POST ${DEFTECH_XHR}`]: () => json({}, 403),
    }),
    { message: `POST ${DEFTECH_XHR} failed: 403` },
  );
});

test("missing total in the heading is reported as ?", async () => {
  const progress = [];
  await run(
    {
      [`GET ${DEFTECH}`]: () =>
        html(listingHtml.replace("<h1>5&nbsp;вакансій</h1>", ""), { cookies: [CSRF_COOKIE] }),
      [`POST ${DEFTECH_XHR}`]: () => json({ num: 0 }),
    },
    DEFTECH,
    { onProgress: (p) => progress.push(p) },
  );
  assert.deepEqual(progress, [{ count: 2, total: "?" }]);
});

test("waits delayMs between batches", async () => {
  const start = Date.now();
  stub = stubFetch(deftechRoutes());
  await parseList(DEFTECH, { delayMs: 50 });
  // One delay between the two batches (none after the last one).
  assert.ok(Date.now() - start >= 45);
});

test("scraping writes nothing to stdout and no files", () => {
  const cwd = mkdtempSync(join(tmpdir(), "dou-list-"));
  const script = `
    const { parseList } = await import(${JSON.stringify(new URL("../src/list.js", import.meta.url).href)});
    const jobs = await parseList("https://deftech.dou.ua/jobs", { delayMs: 0 });
    process.stderr.write("got " + jobs.length);
  `;
  const r = spawnSync(
    process.execPath,
    ["--import", fileURLToPath(new URL("./support/preload.js", import.meta.url)), "--input-type=module", "-e", script],
    { cwd, env: { ...process.env, DOU_STUB: "deftech" }, encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
  assert.equal(r.stderr, "got 4");
  assert.deepEqual(readdirSync(cwd), []);
});
