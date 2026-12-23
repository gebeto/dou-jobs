export const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

/**
 * Sends a request with the desktop User-Agent and throws on a non-2xx status.
 * @param {string} method
 * @param {string} url
 * @param {{ headers?: Record<string, string>, body?: any }} [init]
 * @returns {Promise<Response>}
 */
export async function request(method, url, { headers = {}, body } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { "User-Agent": USER_AGENT, ...headers },
      body,
    });
  } catch (err) {
    throw new Error(`${method} ${url} failed: ${err.message}`, { cause: err });
  }
  if (!res.ok) throw new Error(`${method} ${url} failed: ${res.status}`);
  return res;
}

/** @param {string} url @param {Record<string, string>} [headers] */
export const get = (url, headers) => request("GET", url, { headers });

/** @param {string} url @param {{ headers?: Record<string, string>, body?: any }} init */
export const post = (url, init) => request("POST", url, init);
