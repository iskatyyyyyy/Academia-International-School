import {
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

/**
 * Existing hardcoded Academic Programs. Used automatically whenever
 * `ais_programs` is empty, not yet created, or unreachable so production
 * stays completely intact.
 */
export const FALLBACK_PROGRAMS: readonly AcademicProgram[] = [
  {
    id: "kg",
    title: "Kindergarten",
    level: "Kindergarten",
    ageRange: "Pre-KG – KG2",
    image: "/ADM 8.jpg",
    alt: "Kindergarten children at play",
    tagline: "Early Wonder & Foundational Play",
    description:
      "A nurturing, inquiry-driven environment integrating Montessori sensory principles with joyful guided play, building self-confidence, phonics mastery, and bilingual empathy from day one.",
    summary:
      "Structured play-based learning that awakens phonics, early numeracy, emotional regulation, and joyful social collaboration in a warm, welcoming setting.",
    badges: [
      "Small Class Sizes",
      "1:7 Teacher Ratio",
      "Montessori Sensory",
      "Bilingual Immersion",
    ],
    keyHighlights: [
      "Guided Phonics & Early Literacy Discovery",
      "Hands-on Numeracy & Tactile Math Kits",
      "Conversational Modern Standard Arabic",
      "Motor Skills, Expressive Art & Garden Lab",
    ],
    classTime: "7:30 AM – 1:00 PM",
    capacity: "Max 14 students per homeroom",
    cta: "Explore Kindergarten",
    order: 1,
  },
  {
    id: "gs",
    title: "Grade School",
    level: "Grade School",
    ageRange: "Grades 1 – 6",
    image: "/ADM 9.jpg",
    alt: "Students working together",
    tagline: "Inquiry, Core Literacy & Discovery",
    description:
      "Building reading fluency and mathematical reasoning through collaborative scientific investigations, project-based inquiry, computational robotics, debate, and student leadership.",
    summary:
      "Building reading fluency and mathematical reasoning through collaborative scientific investigations, project-based inquiry, computational robotics, debate, and student leadership.",
    badges: [
      "Small Class Sizes",
      "Singapore Math",
      "STEM & Robotics Lab",
      "Leadership Incubator",
    ],
    keyHighlights: [
      "Structured Cambridge English & Literature",
      "Concrete-Pictorial-Abstract Math Foundations",
      "Integrated Environmental & Earth Sciences",
      "Algorithm Design & Scratch Coding Lab",
      "Junior Toastmasters & Public Speaking",
    ],
    cta: "Explore Grade School",
    order: 2,
  },
  {
    id: "jhs",
    title: "Junior High School",
    level: "Junior High School",
    ageRange: "Grades 7 – 10",
    image: "/ADM 10.jpg",
    alt: "Students in a science classroom",
    tagline: "Strong Foundations for Senior High & Beyond",
    description:
      "The Junior High School Program provides students with a strong academic foundation, essential life skills, and personal development to prepare them for Senior High School and future success.",
    summary:
      "The Junior High School Program provides students with a strong academic foundation, essential life skills, and personal development to prepare them for Senior High School and future success.",
    keyHighlights: [
      "Advanced English, Literature & Research Writing",
      "Algebra, Geometry & Scientific Inquiry",
      "Integrated Sciences with Laboratory Investigations",
      "Arabic Language, Islamic Studies & Qatar History",
      "Critical Thinking, Debate & Student Leadership",
      "Digital Literacy, Coding & Robotics",
    ],
    cta: "Explore Junior High School",
    order: 3,
  },
  {
    id: "shs",
    title: "Senior High School",
    level: "Senior High School",
    ageRange: "Grades 11 – 12",
    image: "/ADM 10.jpg",
    alt: "Students working together at classroom desks",
    tagline: "Six Specialized Senior High School Strands",
    description:
      "Senior High School offers six specialized strands, each blending academic rigour with practical, career-focused experience: STEM, ABM, HUMSS, GAS, TVL-HE, and TVL-ICT.",
    summary:
      "Senior High School offers six strands: STEM, ABM, HUMSS, GAS, TVL-HE, and TVL-ICT.",
    badges: ["STEM", "ABM", "HUMSS", "GAS", "TVL-HE", "TVL-ICT"],
    keyHighlights: [
      "Science, Technology, Engineering, and Mathematics (STEM) for future innovators and problem-solvers.",
      "Accountancy, Business, and Management (ABM) for aspiring entrepreneurs and business leaders.",
      "Humanities and Social Sciences (HUMSS) for future communicators, educators, and public servants.",
      "General Academic Strand (GAS) for students who want a flexible, interdisciplinary pathway.",
      "Technical-Vocational-Livelihood, Home Economics (TVL-HE) for careers in hospitality, culinary arts, and caregiving.",
      "Technical-Vocational-Livelihood, Information and Communications Technology (TVL-ICT) for future developers, technicians, and digital specialists.",
    ],
    cta: "Explore Senior High School",
    order: 4,
  },
];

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

function defaultImageForLevel(level: string): string {
  const lower = level.toLowerCase();
  if (lower.includes("kinder") || lower.includes("early")) return "/ADM 8.jpg";
  if (lower.includes("grade") || lower.includes("primary")) return "/ADM 9.jpg";
  return "/ADM 10.jpg";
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

  const image =
    resolvePocketBaseFileUrl(
      PROGRAMS_COLLECTION,
      record.id,
      record.image,
      baseUrl,
    ) || defaultImageForLevel(level);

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

/**
 * Fetches dynamic academic programs from PocketBase `ais_programs`. Falls back
 * safely to `FALLBACK_PROGRAMS` when PocketBase is unconfigured, unreachable,
 * or returns no records.
 */
export async function fetchPrograms(): Promise<AcademicProgram[]> {
  const baseUrl = getPocketBaseUrl();
  if (!baseUrl) {
    return [...FALLBACK_PROGRAMS];
  }

  try {
    let response = await fetch(
      `${baseUrl}/api/collections/${PROGRAMS_COLLECTION}/records?perPage=100&sort=order,created`,
      {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(5000),
      },
    );

    // PocketBase v0.23+ collections may omit `created` or `order`, causing the
    // sorted query to return 400. Retry unsorted and sort client-side by `order`.
    if (response.status === 400) {
      response = await fetch(
        `${baseUrl}/api/collections/${PROGRAMS_COLLECTION}/records?perPage=100`,
        {
          next: { revalidate: 60 },
          signal: AbortSignal.timeout(5000),
        },
      );
    }

    if (!response.ok) {
      return [...FALLBACK_PROGRAMS];
    }

    const payload =
      (await response.json()) as PocketBaseListResponse<PocketBaseProgramRecord>;
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (items.length === 0) {
      return [...FALLBACK_PROGRAMS];
    }

    return items
      .map((record, index) => mapPocketBaseProgram(record, index, baseUrl))
      .sort((a, b) => a.order - b.order);
  } catch {
    return [...FALLBACK_PROGRAMS];
  }
}
