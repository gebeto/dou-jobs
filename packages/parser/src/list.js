import * as cheerio from "cheerio";
import { get, post } from "./http.js";
import { clean } from "./text.js";

/** @typedef {import("../index.d.ts").Job} Job */
/** @typedef {import("../index.d.ts").ParseListOptions} ParseListOptions */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Checks that `url` is a supported DOU listing and derives its "load more" endpoint.
 * @param {string} url
 * @returns {{ listing: string, xhr: string }}
 */
export function listingEndpoints(url) {
  const unsupported = () => new Error(`not a supported DOU listing: ${url}`);
  let u;
  try {
    u = new URL(url);
  } catch {
    throw unsupported();
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw unsupported();
  const path = u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
  const ok =
    (u.hostname === "deftech.dou.ua" && path === "/jobs/") ||
    (u.hostname === "jobs.dou.ua" && path === "/vacancies/");
  if (!ok) throw unsupported();
  const base = `https://${u.hostname}${path}`;
  return { listing: base + u.search, xhr: `${base}xhr-load/${u.search}` };
}

/**
 * @param {cheerio.CheerioAPI} $
 * @param {any} li
 * @returns {Job}
 */
function parseRow($, li) {
  const el = $(li);
  const titleLink = el.find("a.vt");
  const href = titleLink.attr("href") || "";
  return {
    title: clean(titleLink.text()),
    description: clean(el.find(".sh-info").text()),
    link: href.split("?")[0],
    location: clean(el.find("span.cities").text()),
    company: clean(el.find("a.company").text()),
    date: clean(el.find(".date").text()),
  };
}

/**
 * Parses vacancy rows (`li.l-vacancy`) from an HTML fragment.
 * @param {string} html
 * @param {string} [selector]
 * @returns {Job[]}
 */
export function parseListHtml(html, selector = "li.l-vacancy") {
  const $ = cheerio.load(html);
  return $(selector)
    .toArray()
    .map((li) => parseRow($, li));
}

/**
 * Parses the first listing page: vacancies, total from the heading, CSRF token.
 * @param {string} html
 */
export function parseFirstPage(html) {
  const $ = cheerio.load(html);
  const total = parseInt($("h1").first().text().replace(/\D/g, ""), 10) || "?";
  const jobs = $("#vacancyListId li.l-vacancy")
    .toArray()
    .map((li) => parseRow($, li));
  const token = html.match(/CSRF_TOKEN = "([^"]+)"/)?.[1];
  return { total, jobs, token };
}

/**
 * Scrapes every vacancy of a DOU listing (DefTech board or jobs.dou.ua search).
 * @param {string} url
 * @param {ParseListOptions} [options]
 * @returns {Promise<Job[]>}
 */
export async function parseList(url, { onProgress, delayMs = 300 } = {}) {
  const { listing, xhr } = listingEndpoints(url);

  const res = await get(listing);
  const html = await res.text();
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .find((c) => c.startsWith("csrftoken="));
  const { total, jobs: initial, token } = parseFirstPage(html);
  if (!cookie || !token) throw new Error("CSRF token not found");

  const jobs = [...initial];
  let count = initial.length;
  onProgress?.({ count, total });

  // Emulates clicking "Більше вакансій"
  while (true) {
    const r = await post(xhr, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        Referer: listing,
        Cookie: cookie,
      },
      body: new URLSearchParams({ csrfmiddlewaretoken: token, count: String(count) }),
    });
    const d = await r.json();
    if (d.error || !d.num) break;

    jobs.push(...parseListHtml(d.html));
    count += d.num;
    onProgress?.({ count, total });
    if (d.last) break;
    if (delayMs > 0) await sleep(delayMs);
  }

  // First position wins, last data wins.
  return [...new Map(jobs.map((j) => [j.link, j])).values()];
}
