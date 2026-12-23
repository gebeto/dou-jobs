/**
 * Turns non-breaking spaces into spaces, collapses whitespace runs and trims.
 * @param {string | null | undefined} s
 * @returns {string}
 */
export const clean = (s) =>
  String(s ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
