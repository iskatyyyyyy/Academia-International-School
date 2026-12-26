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
