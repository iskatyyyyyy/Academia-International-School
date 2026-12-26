/**
 * Shared PocketBase URL resolution, file URL building, and plain-text HTML
 * stripping helpers for public CMS collections (`ais_events`, `ais_programs`).
 */

export function getPocketBaseUrl(): string | null {
  const raw =
    process.env.POCKETBASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim() ||
    "";

  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

/**
 * Resolves a PocketBase file field value into a full URL, while passing
 * existing absolute URLs (`http://`, `https://`) and local `/public` paths
 * through unchanged.
 */
export function resolvePocketBaseFileUrl(
  collection: string,
  recordId: string,
  fileValue: string | readonly string[] | null | undefined,
  baseUrl: string | null = getPocketBaseUrl(),
): string {
  const raw = Array.isArray(fileValue)
    ? fileValue.find((entry) => typeof entry === "string" && entry.trim().length > 0)
    : fileValue;
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return "";

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("/")
  ) {
    return value;
  }

  if (!baseUrl || !recordId) return "";
  return `${baseUrl.replace(/\/+$/, "")}/api/files/${encodeURIComponent(
    collection,
  )}/${encodeURIComponent(recordId)}/${encodeURIComponent(value)}`;
}

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  bull: "•",
  middot: "·",
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#([0-9]+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      return mapped !== undefined ? mapped : match;
    });
}

/**
 * Strips raw and HTML-escaped markup (`<p>`, `&lt;p&gt;`, etc.) so PocketBase
 * Editor/HTML fields render cleanly on plain-text card previews.
 */
export function stripHtml(input: unknown): string {
  if (typeof input !== "string" || !input) return "";

  // Decode twice to handle both raw HTML (`<p>`) and escaped/double-escaped
  // HTML (`&lt;p&gt;`, `&amp;lt;p&amp;gt;`) coming from rich-text editors.
  let text = decodeHtmlEntities(decodeHtmlEntities(input));

  // Preserve readable spacing where block/line-break tags separate sentences.
  text = text
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/\s*(p|div|li|h[1-6]|blockquote|tr)\s*>/gi, " ");

  // Remove HTML comments and all remaining HTML tags without mangling
  // plain-text comparisons like "< 5 and > 3".
  text = text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "");

  // Decode any entities revealed after tag removal and normalize whitespace.
  return decodeHtmlEntities(text)
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* PocketHost traffic, rate-limit, timeout, and cold-start resilience  */
/* ------------------------------------------------------------------ */

export const POCKETHOST_ISR_REVALIDATE_SECONDS = 300;

export const POCKETHOST_BUSY_MESSAGE =
  "Our servers are busy right now—please wait a moment and try again, or contact info@academiaedu.org.";

export type PocketHostRateLimitInfo = {
  limit: string | null;
  remaining: string | null;
  reset: string | null;
  retryAfter: string | null;
};

export function extractPocketHostRateLimitInfo(
  headers: Headers | Record<string, string> | undefined,
): PocketHostRateLimitInfo {
  if (!headers) {
    return { limit: null, remaining: null, reset: null, retryAfter: null };
  }

  const read = (name: string): string | null => {
    if (headers instanceof Headers) {
      return headers.get(name);
    }
    const lower = name.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === lower) return value;
    }
    return null;
  };

  return {
    limit: read("x-pockethost-ratelimit-limit"),
    remaining: read("x-pockethost-ratelimit-remaining"),
    reset: read("x-pockethost-ratelimit-reset"),
    retryAfter: read("retry-after"),
  };
}

export function isPocketHostColdStartStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export function isTimeoutOrAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as {
    name?: string;
    message?: string;
    isAbort?: boolean;
  };
  if (candidate.isAbort) return true;
  if (candidate.name === "AbortError" || candidate.name === "TimeoutError") {
    return true;
  }
  return (
    typeof candidate.message === "string" &&
    /timed?\s*out|aborted/i.test(candidate.message)
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type PocketHostFetchOutcome =
  | { ok: true; response: Response }
  | {
      ok: false;
      reason: "rate_limited" | "cold_start" | "timeout" | "network" | "http";
      status?: number;
      rateLimit?: PocketHostRateLimitInfo;
      message: string;
      response?: Response;
    };

export async function fetchPocketHost(
  url: string,
  init: RequestInit & { next?: { revalidate?: number } } = {},
  options: {
    label: string;
    timeoutMs?: number;
    retryOnColdStart?: boolean;
    retryOnTimeout?: boolean;
    retryDelayMs?: number;
  },
): Promise<PocketHostFetchOutcome> {
  const {
    label,
    timeoutMs = 8000,
    retryOnColdStart = true,
    retryOnTimeout = false,
    retryDelayMs = 1500,
  } = options;

  const maxAttempts = retryOnColdStart || retryOnTimeout ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.status === 429) {
        const rateLimit = extractPocketHostRateLimitInfo(response.headers);
        console.warn(`[${label}] PocketHost rate limit hit (HTTP 429):`, rateLimit);
        return {
          ok: false,
          reason: "rate_limited",
          status: 429,
          rateLimit,
          message: POCKETHOST_BUSY_MESSAGE,
          response,
        };
      }

      if (isPocketHostColdStartStatus(response.status)) {
        console.warn(
          `[${label}] PocketHost cold start / gateway error (HTTP ${response.status}, attempt ${attempt}/${maxAttempts}).`,
        );
        if (retryOnColdStart && attempt < maxAttempts) {
          await sleep(retryDelayMs);
          continue;
        }
        return {
          ok: false,
          reason: "cold_start",
          status: response.status,
          message: POCKETHOST_BUSY_MESSAGE,
          response,
        };
      }

      if (!response.ok) {
        return {
          ok: false,
          reason: "http",
          status: response.status,
          message: `PocketBase responded with HTTP ${response.status}.`,
          response,
        };
      }

      return { ok: true, response };
    } catch (error) {
      const timedOut = isTimeoutOrAbortError(error);
      console.warn(
        `[${label}] PocketHost request ${timedOut ? "timed out" : "failed"} (attempt ${attempt}/${maxAttempts}):`,
        error instanceof Error ? error.message : error,
      );

      if (timedOut && retryOnTimeout && attempt < maxAttempts) {
        await sleep(retryDelayMs);
        continue;
      }

      return {
        ok: false,
        reason: timedOut ? "timeout" : "network",
        message: POCKETHOST_BUSY_MESSAGE,
      };
    }
  }

  return {
    ok: false,
    reason: "cold_start",
    message: POCKETHOST_BUSY_MESSAGE,
  };
}
