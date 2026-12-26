/**
 * Shared anti-bot helpers for the public server actions.
 *
 * The hidden `bot_check` input is rendered off-screen in the Contact and
 * Admissions forms. Real users never see or fill it; naive bots usually fill
 * every input they find. Any non-empty value is treated as a bot submission.
 */

export const HONEYPOT_FIELD = "bot_check" as const;
export const HONEYPOT_FIELDS = ["bot_check", "website"] as const;

export type HoneypotPayload = {
  [HONEYPOT_FIELD]?: unknown;
  website?: unknown;
};

/** Returns the first non-empty raw honeypot value, or an empty string. */
export function getHoneypotValue(input: unknown): string {
  if (!input || typeof input !== "object") return "";

  const record = input as Record<string, unknown>;

  for (const field of HONEYPOT_FIELDS) {
    const raw = record[field];
    if (raw == null) continue;

    // Do not trim: whitespace or any other character means the field was filled.
    if (typeof raw === "string") {
      if (raw !== "") return raw;
      continue;
    }

    try {
      const serialized = JSON.stringify(raw);
      if (serialized) return serialized;
    } catch {
      const text = String(raw);
      if (text) return text;
    }
  }

  return "";
}

export function isHoneypotTripped(input: unknown): boolean {
  return getHoneypotValue(input) !== "";
}

type SafeLogOptions = {
  maxStringLength?: number;
  maxDepth?: number;
  maxArrayLength?: number;
  maxKeys?: number;
};

/**
 * Produces a JSON-safe, size-bounded representation of a payload for the
 * deployment logs. Strings are truncated, arrays/objects are capped, and
 * File/Blob instances are reduced to metadata so an attacker cannot flood
 * Vercel's log viewer with a multi-megabyte request body.
 */
export function toSafeLogValue(
  value: unknown,
  options: SafeLogOptions = {},
): unknown {
  const {
    maxStringLength = 160,
    maxDepth = 4,
    maxArrayLength = 20,
    maxKeys = 30,
  } = options;

  const seen = new WeakSet<object>();

  function walk(current: unknown, depth: number): unknown {
    if (current == null) return current;

    if (typeof current === "string") {
      return current.length > maxStringLength
        ? `${current.slice(0, maxStringLength)}… (${current.length} chars)`
        : current;
    }

    if (
      typeof File !== "undefined" &&
      current instanceof File
    ) {
      return `[File ${current.name || "unnamed"} (${current.size} bytes, ${current.type || "unknown"})]`;
    }

    if (
      typeof Blob !== "undefined" &&
      current instanceof Blob
    ) {
      return `[Blob (${current.size} bytes, ${current.type || "unknown"})]`;
    }

    if (typeof current !== "object") return current;

    if (depth >= maxDepth) return "[Max depth reached]";

    if (seen.has(current)) return "[Circular]";
    seen.add(current);

    if (Array.isArray(current)) {
      return current
        .slice(0, maxArrayLength)
        .map((item) => walk(item, depth + 1));
    }

    const entries = Object.entries(current as Record<string, unknown>).slice(
      0,
      maxKeys,
    );

    return Object.fromEntries(
      entries.map(([key, item]) => [key, walk(item, depth + 1)]),
    );
  }

  return walk(value, 0);
}

/** Formats the sanitized payload as a single log-friendly JSON string. */
export function toSafeLogString(
  value: unknown,
  options?: SafeLogOptions,
): string {
  try {
    return JSON.stringify(toSafeLogValue(value, options));
  } catch {
    return "[Unserializable payload]";
  }
}
