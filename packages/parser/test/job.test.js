import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { parseJob, vacancyLink, parseJobHtml } from "../src/job.js";
import { USER_AGENT } from "../src/http.js";
import { stubFetch, vacancyRoutes, html } from "./support/fetch-stub.js";

const DEFTECH_VACANCY = "https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/";
const JOBS_VACANCY = "https://jobs.dou.ua/companies/acme/vacancies/370631/";

let stub;
afterEach(() => stub?.restore());
const run = (url, routes = vacancyRoutes()) => {
  stub = stubFetch(routes);
  return parseJob(url);
};

// --- URLs --------------------------------------------------------------

test("vacancyLink accepts both hosts and normalizes the link", () => {
  assert.equal(vacancyLink(DEFTECH_VACANCY), DEFTECH_VACANCY);
  assert.equal(
    vacancyLink("https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824"),
    DEFTECH_VACANCY,
  );
  assert.equal(
    vacancyLink("https://jobs.dou.ua/companies/x/vacancies/1/?from=list"),
    "https://jobs.dou.ua/companies/x/vacancies/1/",
  );
  assert.equal(
    vacancyLink("https://deftech.dou.ua/companies/x/vacancies/1"),
    "https://deftech.dou.ua/companies/x/vacancies/1/",
  );
});

for (const url of [
  "https://jobs.dou.ua/vacancies/?search=react",
  "https://jobs.dou.ua/jobs/companies/x/vacancies/1/",
  "https://jobs.dou.ua/companies/x/vacancies/abc/",
  "https://example.com/companies/x/vacancies/1/",
  "nope",
]) {
  test(`unsupported vacancy URL ${url} fails without a request`, async () => {
    await assert.rejects(run(url), { message: `not a supported DOU vacancy URL: ${url}` });
    assert.equal(stub.calls.length, 0);
  });
}

// --- DefTech vacancy with a badge ----------------------------------------

test("DefTech vacancy: fields, with date, badges and company kept apart", async () => {
  const job = await run(DEFTECH_VACANCY);
  const { description, ...fields } = job;
  assert.deepEqual(fields, {
    title: "PCB Design Engineer",
    company: "Wild Hornets Company",
    location: "Київ",
    date: "3 грудня 2026",
    badges: ["бронювання"],
    salary: "",
    link: DEFTECH_VACANCY,
  });
  assert.equal(typeof description, "string");
  assert.equal(stub.calls.length, 1);
  assert.equal(stub.calls[0].method, "GET");
  assert.equal(stub.calls[0].headers.get("user-agent"), USER_AGENT);
});

test("DefTech vacancy: a list section turns into **heading** plus - lines", async () => {
  const { description } = await run(DEFTECH_VACANCY);
  assert.match(
    description,
    /\*\*Чим ти будеш займатися:\*\*\n\n- Проєктування, компонування та трасування друкованих плат у EasyEDA\.\n- Створення, перевірка та підтримка бібліотек електронних компонентів\.\n- Проведення ERC\/DRC перевірок\./,
  );
});

test("DefTech vacancy: Markdown has paragraphs, links, no HTML and no share widgets", async () => {
  const { description } = await run(DEFTECH_VACANCY);
  assert.ok(description.startsWith("**Дикі Шершні (Wild Hornets)** — українська"), description);
  assert.match(description, /\n\nШукаємо PCB Design Engineer/);
  assert.match(description, /\[сайті\]\(https:\/\/wildhornets\.com\/careers\)/);
  assert.doesNotMatch(description, /<\/?[a-z][^>]*>/i);
  assert.doesNotMatch(description, /\u00a0/);
  assert.doesNotMatch(description, /Facebook|LinkedIn|Відгукнутися|impressions/);
  assert.equal(description, description.trim());
});

// --- jobs.dou.ua vacancy without a badge -------------------------------

test("jobs.dou.ua vacancy without a badge, with salary, remote place", async () => {
  const job = await run(`${JOBS_VACANCY}?from=list_hot`);
  const { description, ...fields } = job;
  assert.deepEqual(fields, {
    title: "Software engineer",
    company: "Acme Software",
    location: "за кордоном, віддалено",
    date: "17 листопада 2026",
    badges: [],
    salary: "від $1200",
    link: JOBS_VACANCY,
  });
  assert.equal(stub.calls[0].url, JOBS_VACANCY);
  assert.equal(
    description,
    [
      "### Про нас",
      "",
      "Будуємо _сервіси_ для логістики.",
      "",
      "**ОБОВ’ЯЗКИ:**",
      "",
      "1. Розробка API на Node.js.",
      "2. Code review.",
      "",
      "Пишіть: [hr@acme.test](mailto:hr@acme.test)",
    ].join("\n"),
  );
});

// --- failures ------------------------------------------------------------

test("page without a vacancy fails with an error naming the URL", async () => {
  const url = "https://jobs.dou.ua/companies/x/vacancies/2/";
  await assert.rejects(
    run(url, { [`GET ${url}`]: () => html("<html><body><h1>Вакансію закрито</h1></body></html>") }),
    { message: `no vacancy found at ${url}` },
  );
});

test("missing elements give empty strings and arrays", () => {
  const job = parseJobHtml(
    '<div class="b-vacancy"><h1>T</h1></div><div class="vacancy-section"><p>x</p></div>',
    "https://jobs.dou.ua/companies/x/vacancies/3/",
  );
  assert.deepEqual(job, {
    title: "T",
    company: "",
    location: "",
    date: "",
    badges: [],
    salary: "",
    link: "https://jobs.dou.ua/companies/x/vacancies/3/",
    description: "x",
  });
});

test("404 fails with the URL and status", async () => {
  const url = "https://jobs.dou.ua/companies/gone/vacancies/1/";
  await assert.rejects(run(url), { message: `GET ${url} failed: 404` });
});
