// JSON API SearXNG; используется и проверкой настроек, и инструментом модели.
import { ErrorCode, LlamaError, abortedError } from "./llama.js";
import { parseSearxngUrl } from "./web-settings.js";

const TIMEOUT_MS = 30_000;

function failure(message) {
  return new LlamaError(ErrorCode.BAD_RESPONSE, message);
}

// Проверка при фокусе не отправляет поисковый запрос внешним движкам.
export async function checkSearchHealth(baseUrl) {
  const url = parseSearxngUrl(baseUrl);
  if (!url) throw failure("Check the SearXNG address in Settings.");
  if (!(await chrome.permissions.contains({ origins: [`${url.origin}/*`] }))) {
    throw failure(`Save the SearXNG address in Settings to grant access to ${url.origin}.`);
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/healthz`;
  const signal = AbortSignal.timeout(3000);
  try {
    const response = await fetch(url.href, {
      signal, cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw failure(`SearXNG health check failed (HTTP ${response.status}).`);
    if ((await response.text()).trim() !== "OK") throw failure("Unexpected SearXNG health response. Check its address in Settings.");
  } catch (err) {
    if (err instanceof LlamaError) throw err;
    if (signal.aborted) throw failure("SearXNG did not respond within 3 seconds. Check the server and refresh.");
    throw failure(`Could not contact SearXNG at ${url.origin}. Start the server and refresh.`);
  }
}

export async function searchWeb(baseUrl, query, { signal } = {}) {
  if (signal?.aborted) throw abortedError();
  const url = parseSearxngUrl(baseUrl);
  if (!url) throw failure("Check the SearXNG address in Settings. Use an HTTP(S) base URL without credentials, query or fragment.");
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/search`;
  url.search = new URLSearchParams({ q: query, format: "json", categories: "general" }).toString();
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const response = await fetch(url.href, {
      headers: { Accept: "application/json" },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) {
      const messages = {
        403: "SearXNG denied JSON search. Enable json in search.formats in settings.yml and restart SearXNG; also check access restrictions.",
        429: "SearXNG search limit reached. Try again later or check its limiter settings.",
      };
      throw failure(messages[response.status] ?? `SearXNG search failed (HTTP ${response.status}). Check the server.`);
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw failure("SearXNG did not return JSON. Check the server address and enable json in search.formats in settings.yml.");
    }
    if (!data || !Array.isArray(data.results) || data.error) {
      throw failure("SearXNG returned an invalid search response: missing results list or server error.");
    }
    return data;
  } catch (err) {
    if (signal?.aborted) throw abortedError();
    if (timeout.aborted) throw failure("SearXNG search timed out. Check the server and try again.");
    if (err instanceof LlamaError) throw err;
    throw failure(`Could not contact SearXNG at ${url.origin}. Check the container, address and browser permission in Settings.`);
  }
}
