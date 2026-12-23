import * as cheerio from "cheerio";
import TurndownService from "turndown";
import { get } from "./http.js";
import { clean } from "./text.js";

/** @typedef {import("../index.d.ts").JobDetail} JobDetail */

const VACANCY_PATH = {
  "deftech.dou.ua": /^(?:\/jobs)?\/companies\/[^/]+\/vacancies\/\d+\/?$/,
  "jobs.dou.ua": /^\/companies\/[^/]+\/vacancies\/\d+\/?$/,
};

/**
 * Checks that `url` is a supported DOU vacancy URL and returns its normalized link
 * (no query string, trailing slash).
 * @param {string} url
 * @returns {string}
 */
export function vacancyLink(url) {
  const unsupported = () => new Error(`not a supported DOU vacancy URL: ${url}`);
  let u;
  try {
    u = new URL(url);
  } catch {
    throw unsupported();
  }
  const re = VACANCY_PATH[u.hostname];
  if ((u.protocol !== "https:" && u.protocol !== "http:") || !re?.test(u.pathname)) {
    throw unsupported();
  }
  const path = u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
  return `https://${u.hostname}${path}`;
}

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  strongDelimiter: "**",
});

// Turndown's default pads markers to 4 columns ("-   item"); use "- item" / "1. item".
turndown.addRule("listItem", {
  filter: "li",
  replacement(content, node, options) {
    const parent = node.parentNode;
    let prefix = `${options.bulletListMarker} `;
    if (parent?.nodeName === "OL") {
      const start = Number(parent.getAttribute("start")) || 1;
      const index = Array.prototype.indexOf.call(parent.children, node);
      prefix = `${start + index}. `;
    }
    const indent = " ".repeat(prefix.length);
    const body = content
      .replace(/^\n+/, "")
      .replace(/\n+$/, "\n")
      .replace(/\n/gm, `\n${indent}`);
    return prefix + body + (node.nextSibling && !/\n$/.test(body) ? "\n" : "");
  },
});

/**
 * Converts vacancy body HTML to Markdown.
 * @param {string} html
 * @returns {string}
 */
export function toMarkdown(html) {
  return turndown
    .turndown(html)
    .replace(/\u00a0/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Parses a vacancy page.
 * @param {string} html
 * @param {string} link normalized vacancy link
 * @returns {JobDetail}
 */
export function parseJobHtml(html, link) {
  const $ = cheerio.load(html);
  const h1 = $(".b-vacancy h1").first();
  const body = $(".vacancy-section").first();
  if (!h1.length || !body.length) throw new Error(`no vacancy found at ${link}`);

  const dateEl = $(".l-vacancy .date").first();
  const date = dateEl
    .contents()
    .toArray()
    .filter((n) => n.type === "text")
    .map((n) => $(n).text())
    .join(" ");

  return {
    title: clean(h1.text()),
    company: clean($(".b-compinfo .l-n a").first().text()),
    location: clean($(".l-vacancy .place").first().text()),
    date: clean(date),
    badges: dateEl
      .find(".badge")
      .toArray()
      .map((b) => clean($(b).text()))
      .filter(Boolean),
    salary: clean($(".l-vacancy .salary").first().text()),
    link,
    description: toMarkdown(body.html() ?? ""),
  };
}

/**
 * Fetches and parses one DOU vacancy page.
 * @param {string} url
 * @returns {Promise<JobDetail>}
 */
export async function parseJob(url) {
  const link = vacancyLink(url);
  const res = await get(link);
  return parseJobHtml(await res.text(), link);
}
