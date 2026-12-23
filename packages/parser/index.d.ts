/** One vacancy row from a DOU listing. */
export interface Job {
  /** Job title. */
  title: string;
  /** Short description shown in the listing. */
  description: string;
  /** Vacancy URL without its query string. */
  link: string;
  /** City or cities; empty when the listing shows none. */
  location: string;
  /** Hiring company. */
  company: string;
  /** Publication date as shown on DOU (Ukrainian), e.g. "20 жовтня". */
  date: string;
}

/** A single vacancy page. */
export interface JobDetail {
  /** Job title. */
  title: string;
  /** Company name only. */
  company: string;
  /** Place as shown on the page, e.g. "Київ" or "за кордоном, віддалено". */
  location: string;
  /** Publication date only, without badges, e.g. "3 грудня 2026". */
  date: string;
  /** Badges shown next to the date, in page order, e.g. ["бронювання"]. */
  badges: string[];
  /** Salary as shown, or an empty string. */
  salary: string;
  /** The vacancy URL without its query string, ending in "/". */
  link: string;
  /** Full vacancy text as Markdown. */
  description: string;
}

export interface ParseListProgress {
  /** Vacancies loaded so far (before deduplication). */
  count: number;
  /** Total from the page heading, or "?" when it is missing. */
  total: number | "?";
}

export interface ParseListOptions {
  /** Called after the first page and after each "load more" batch. */
  onProgress?: (progress: ParseListProgress) => void;
  /** Delay between "load more" requests, in milliseconds. Default 300. */
  delayMs?: number;
}

/**
 * Scrapes every vacancy of a DOU listing: the DefTech board
 * (`https://deftech.dou.ua/jobs`) or a `https://jobs.dou.ua/vacancies/` search.
 * Vacancies are deduplicated by `link`.
 * @throws Error for an unsupported URL, a non-2xx response or a missing CSRF token.
 */
export function parseList(url: string, options?: ParseListOptions): Promise<Job[]>;

/**
 * Fetches and parses one DOU vacancy page (jobs.dou.ua or deftech.dou.ua).
 * @throws Error for an unsupported URL, a non-2xx response or a page without a vacancy.
 */
export function parseJob(url: string): Promise<JobDetail>;
