import { readFileSync } from "node:fs";

const fixture = (name) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

export const DEFTECH = "https://deftech.dou.ua/jobs/";
export const DEFTECH_XHR = "https://deftech.dou.ua/jobs/xhr-load/";
export const CSRF_COOKIE = "csrftoken=cookie123; Path=/; SameSite=Lax";

export const html = (body, { status = 200, cookies = [] } = {}) => {
  const headers = new Headers({ "Content-Type": "text/html; charset=utf-8" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(body, { status, headers });
};
export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/** Responses for a full DefTech scrape: first page, one batch, last batch. */
export function deftechRoutes() {
  const batches = [
    JSON.parse(fixture("xhr-batch.json")),
    JSON.parse(fixture("xhr-last.json")),
  ];
  return {
    [`GET ${DEFTECH}`]: () => html(fixture("listing.html"), { cookies: [CSRF_COOKIE] }),
    [`POST ${DEFTECH_XHR}`]: () => json(batches.shift() ?? { num: 0 }),
  };
}

export const vacancyRoutes = () => ({
  "GET https://deftech.dou.ua/jobs/companies/wild-hornets-company/vacancies/381824/": () =>
    html(fixture("vacancy-deftech.html")),
  "GET https://jobs.dou.ua/companies/acme/vacancies/370631/": () =>
    html(fixture("vacancy-jobs.html")),
  "GET https://jobs.dou.ua/companies/gone/vacancies/1/": () =>
    html("<html><body><h1>Not found</h1></body></html>", { status: 404 }),
});

/**
 * Replaces globalThis.fetch with a router keyed by "METHOD url".
 * Returns the list of recorded calls and a restore function.
 */
export function stubFetch(routes) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method ?? "GET";
    const key = `${method} ${url}`;
    calls.push({ method, url: String(url), headers: new Headers(init.headers), body: init.body });
    const route = routes[key];
    if (!route) return new Response("not stubbed", { status: 599 });
    return route({ url, init });
  };
  return { calls, restore: () => (globalThis.fetch = original) };
}
