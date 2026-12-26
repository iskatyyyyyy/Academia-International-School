import {
  POCKETHOST_BUSY_MESSAGE,
  POCKETHOST_ISR_REVALIDATE_SECONDS,
  fetchPocketHost,
  getPocketBaseUrl,
  resolvePocketBaseFileUrl,
  stripHtml,
} from "@/app/lib/pocketbase/utils";

export type AcademicProgram = {
  id: string;
  title: string;
  level: string;
  ageRange?: string;
  tagline?: string;
  description?: string;
  summary?: string;
  badges?: readonly string[];
  keyHighlights?: readonly string[];
  classTime?: string;
  capacity?: string;
  image: string;
  alt: string;
  cta: string;
  order: number;
};

type PocketBaseProgramRecord = {
  id: string;
  title?: string;
  level?: string;
  category?: string;
  age_range?: string;
  ageRange?: string;
  tagline?: string;
  description?: string;
  summary?: string;
  badges?: unknown;
  tags?: unknown;
  highlights?: unknown;
  curriculum?: unknown;
  keyHighlights?: unknown;
  class_time?: string;
  classTime?: string;
  capacity?: string;
  image?: string | string[];
  alt?: string;
  cta?: string;
  order?: number | string;
};

type PocketBaseListResponse<T> = {
  items?: T[];
};

const PROGRAMS_COLLECTION = "ais_programs";

function parseStringList(value: unknown, splitOnComma = false): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => stripHtml(typeof item === "string" ? item : String(item ?? "")))
      .filter(Boolean);
  }

  if (typeof value !== "string") return [];
  const trimmed = value.trim();
  if (!trimmed) return [];

  // Support JSON-encoded string arrays stored in a PocketBase text column.
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => stripHtml(typeof item === "string" ? item : String(item ?? "")))
          .filter(Boolean);
      }
    } catch {
      // Fall through to delimiter parsing.
    }
  }

  // Support HTML <li> lists from PocketBase Editor fields.
  if (/<li[\s>]/i.test(trimmed) || /&lt;li[\s&]/i.test(trimmed)) {
    const normalized = trimmed
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">");
    const matches = [...normalized.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
    if (matches.length > 0) {
      return matches.map((m) => stripHtml(m[1])).filter(Boolean);
    }
  }

  const splitter = splitOnComma ? /[\r\n,]+/ : /[\r\n]+/;
  return trimmed
    .split(splitter)
    .map((entry) => stripHtml(entry).replace(/^[-•*]\s*/, ""))
    .filter(Boolean);
}

function mapPocketBaseProgram(
  record: PocketBaseProgramRecord,
  index: number,
  baseUrl: string,
): AcademicProgram {
  const title = stripHtml(record.title) || stripHtml(record.level) || "Academic Program";
  const level = stripHtml(record.level) || stripHtml(record.category) || title;
  const ageRange = stripHtml(record.age_range ?? record.ageRange) || undefined;
  const tagline = stripHtml(record.tagline) || undefined;
  const description = stripHtml(record.description) || undefined;
  const summary = stripHtml(record.summary) || description;
  const classTime = stripHtml(record.class_time ?? record.classTime) || undefined;
  const capacity = stripHtml(record.capacity) || undefined;

  const badges = parseStringList(record.badges ?? record.tags, true);
  const keyHighlights = parseStringList(
    record.highlights ?? record.curriculum ?? record.keyHighlights,
    false,
  );

  const image = resolvePocketBaseFileUrl(
    PROGRAMS_COLLECTION,
    record.id,
    record.image,
    baseUrl,
  );

  const alt = stripHtml(record.alt) || title;
  const cta = stripHtml(record.cta) || `Explore ${title}`;
  const parsedOrder =
    typeof record.order === "number"
      ? record.order
      : typeof record.order === "string" && record.order.trim() !== ""
        ? Number(record.order)
        : Number.NaN;
  const order = Number.isFinite(parsedOrder) ? parsedOrder : index + 1;

  return {
    id: record.id,
    title,
    level,
    ageRange,
    tagline,
    description,
    summary,
    badges: badges.length > 0 ? badges : undefined,
    keyHighlights: keyHighlights.length > 0 ? keyHighlights : undefined,
    classTime,
    capacity,
    image,
    alt,
    cta,
    order,
  };
}

export type FetchProgramsResult = {
  programs: AcademicProgram[];
  /** Populated when PocketHost is rate-limited, waking from cold start, or unreachable. */
  retryMessage?: string;
};

/**
 * Fetches dynamic academic programs from PocketBase `ais_programs`, returning
 * a clear retry message when PocketHost responds with 429, times out, or hits
 * a cold-start gateway error.
 */
export async function fetchProgramsWithStatus(): Promise<FetchProgramsResult> {
  const baseUrl = getPocketBaseUrl();
  if (!baseUrl) {
    return { programs: [] };
  }

  try {
    let result = await fetchPocketHost(
      `${baseUrl}/api/collections/${PROGRAMS_COLLECTION}/records?perPage=100&sort=order,created`,
      {
        next: { revalidate: POCKETHOST_ISR_REVALIDATE_SECONDS },
      },
      {
        label: "programs-pocketbase",
        timeoutMs: 8000,
        retryOnColdStart: true,
        retryOnTimeout: true,
        retryDelayMs: 1200,
      },
    );

    // PocketBase v0.23+ collections may omit `created` or `order`, causing the
    // sorted query to return 400. Retry unsorted and sort client-side by `order`.
    if (!result.ok && result.status === 400) {
      result = await fetchPocketHost(
        `${baseUrl}/api/collections/${PROGRAMS_COLLECTION}/records?perPage=100`,
        {
          next: { revalidate: POCKETHOST_ISR_REVALIDATE_SECONDS },
        },
        {
          label: "programs-pocketbase",
          timeoutMs: 8000,
          retryOnColdStart: true,
          retryOnTimeout: true,
          retryDelayMs: 1200,
        },
      );
    }

    if (!result.ok) {
      const isTransient =
        result.reason === "rate_limited" ||
        result.reason === "cold_start" ||
        result.reason === "timeout" ||
        result.reason === "network";
      return {
        programs: [],
        retryMessage: isTransient ? POCKETHOST_BUSY_MESSAGE : undefined,
      };
    }

    const payload =
      (await result.response.json()) as PocketBaseListResponse<PocketBaseProgramRecord>;
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (items.length === 0) {
      return { programs: [] };
    }

    return {
      programs: items
        .map((record, index) => mapPocketBaseProgram(record, index, baseUrl))
        .sort((a, b) => a.order - b.order),
    };
  } catch {
    return { programs: [], retryMessage: POCKETHOST_BUSY_MESSAGE };
  }
}

/**
 * Fetches dynamic academic programs strictly from PocketBase `ais_programs`.
 * Returns an empty array if PocketBase is unconfigured, unreachable, or has no
 * published records so callers render a clean empty/unavailable UI state.
 */
export async function fetchPrograms(): Promise<AcademicProgram[]> {
  const { programs } = await fetchProgramsWithStatus();
  return programs;
}
