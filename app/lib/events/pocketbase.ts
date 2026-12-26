import {
  POCKETHOST_ISR_REVALIDATE_SECONDS,
  fetchPocketHost,
  getPocketBaseUrl,
  resolvePocketBaseFileUrl,
  stripHtml,
} from "@/app/lib/pocketbase/utils";
import { UNSPLASH } from "@/app/lib/unsplash";

export type EventIconName =
  | "bolt"
  | "flask"
  | "sparkles"
  | "book"
  | "palette"
  | "music"
  | "calendar"
  | "pin"
  | "clock"
  | "image"
  | "building"
  | "video";

export type VideoProvider = "youtube" | "facebook" | "direct" | "external";

export type ParsedVideoMedia = {
  provider: VideoProvider;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  watchUrl: string;
  videoId?: string;
};

export type EventItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  year: string;
  category: string;
  location: string;
  image: string;
  alt: string;
  video: boolean;
  videoUrl: string;
  badge: string;
  badgeIcon: EventIconName;
  locationIcon: EventIconName;
  tag: string;
  aspect: string;
  overlayFrom: string;
  overlayVia: string;
};

type PocketBaseEventRecord = {
  id: string;
  title?: string;
  description?: string;
  date?: string;
  year?: string;
  category?: string;
  location?: string;
  image?: string | string[];
  video?: boolean;
  videoUrl?: string;
  video_url?: string;
};

type PocketBaseListResponse<T> = {
  items?: T[];
};

const EVENTS_COLLECTION = "ais_events";

const ASPECT_CYCLE = [
  "aspect-[4/3]",
  "aspect-[3/4]",
  "aspect-[16/9]",
  "aspect-[4/3]",
  "aspect-[3/4]",
  "aspect-square",
] as const;

/**
 * Existing hardcoded Campus Life moments. Used automatically whenever
 * `ais_events` is empty, not yet created, or unreachable so the page never
 * breaks during deployment.
 */
export const FALLBACK_EVENTS: readonly EventItem[] = [
  {
    id: "sports-day",
    category: "Sports & Wellness",
    badge: "Athletics & Team Spirit",
    badgeIcon: "bolt",
    title: "Annual Sports Day",
    description:
      "Healthy competition and team spirit on our FIFA-grade outdoor tracks and sun-shaded fields.",
    date: "Winter Term Milestone",
    year: "",
    image: UNSPLASH.sportsDay,
    alt: "Elementary school students during Annual Sports Day in Doha",
    video: false,
    videoUrl: "",
    aspect: "aspect-[4/3]",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/30",
    location: "Winter Term Milestone",
    locationIcon: "calendar",
    tag: "Grades 1 – 6",
  },
  {
    id: "science-fair",
    category: "STEM & Innovation",
    badge: "Inquiry & Hands-On STEM",
    badgeIcon: "flask",
    title: "Elementary Science Fair",
    description:
      "Young scientists formulating hypotheses, testing chemical reactions, and presenting findings to parents.",
    date: "Annual Showcase",
    year: "",
    image: UNSPLASH.scienceFair,
    alt: "Elementary Science Fair project demonstration",
    video: false,
    videoUrl: "",
    aspect: "aspect-[3/4]",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
    location: "Discovery Atrium",
    locationIcon: "pin",
    tag: "Annual Showcase",
  },
  {
    id: "eco-garden",
    category: "Campus Traditions",
    badge: "Environmental Stewardship",
    badgeIcon: "sparkles",
    title: "Sensory Garden & Eco-Harvest",
    description:
      "Learning sustainable agriculture, native flora, and botanical science hands-on on our green rooftop.",
    date: "Weekly Eco-Clubs",
    year: "",
    image: UNSPLASH.ecoGarden,
    alt: "Students in rooftop organic garden in Doha",
    video: false,
    videoUrl: "",
    aspect: "aspect-[16/9]",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
    location: "Weekly Eco-Clubs",
    locationIcon: "clock",
    tag: "All Primary",
  },
  {
    id: "book-week",
    category: "Arts & Culture",
    badge: "Literacy & Storytelling",
    badgeIcon: "book",
    title: "Book Week Parade",
    description:
      "Beloved storybook characters come alive as students foster a lifelong love for reading and literary exploration.",
    date: "Spring Literary Festival",
    year: "",
    image: UNSPLASH.readingLoft,
    alt: "Elementary children in World Book Week character costumes parade",
    video: false,
    videoUrl: "",
    aspect: "aspect-[4/3]",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
    location: "Spring Literary Festival",
    locationIcon: "calendar",
    tag: "KG – Grade 6",
  },
  {
    id: "studio-arts",
    category: "Arts & Culture",
    badge: "Visual Arts & Craftsmanship",
    badgeIcon: "palette",
    title: "Studio Arts & Ceramic Craft",
    description:
      "Tactile creative exploration with clay modeling, water marbling, and Islamic geometric patterns.",
    date: "Weekly Elective",
    year: "",
    image: UNSPLASH.ceramicStudio,
    alt: "Young elementary children in pottery and watercolor art class",
    video: false,
    videoUrl: "",
    aspect: "aspect-[3/4]",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
    location: "Sunlit Arts Pavilion",
    locationIcon: "image",
    tag: "Weekly Elective",
  },
  {
    id: "musical-gala",
    category: "Arts & Culture",
    badge: "Performing Arts",
    badgeIcon: "music",
    title: "Moving-Up & Musical Gala",
    description:
      "Violin ensembles, vocal harmonies, and celebration of student progression in our Qatar National Convention auditorium.",
    date: "End of Year Celebration",
    year: "",
    image: UNSPLASH.musicalGala,
    alt: "Junior orchestra and choir performing on Doha stage",
    video: false,
    videoUrl: "",
    aspect: "aspect-square",
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
    location: "Grand Auditorium",
    locationIcon: "building",
    tag: "End of Year Celebration",
  },
];

function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = normalizeExternalUrl(rawUrl);
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split("/").filter(Boolean);
      const markerIndex = parts.findIndex((segment) =>
        ["embed", "shorts", "live", "v"].includes(segment),
      );
      if (markerIndex !== -1) {
        const id = parts[markerIndex + 1];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function isFacebookVideoUrl(rawUrl: string): boolean {
  const trimmed = normalizeExternalUrl(rawUrl);
  if (!trimmed) return false;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "facebook.com" ||
      host.endsWith(".facebook.com") ||
      host === "fb.watch" ||
      host.endsWith(".fb.watch")
    );
  } catch {
    return false;
  }
}

export function parseVideoMedia(rawUrl: string): ParsedVideoMedia | null {
  const watchUrl = normalizeExternalUrl(rawUrl);
  if (!watchUrl) return null;

  const youtubeId = extractYouTubeVideoId(watchUrl);
  if (youtubeId) {
    return {
      provider: "youtube",
      videoId: youtubeId,
      embedUrl: `https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`,
      thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
      watchUrl,
    };
  }

  if (isFacebookVideoUrl(watchUrl)) {
    return {
      provider: "facebook",
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        watchUrl,
      )}&show_text=false&t=0`,
      thumbnailUrl: null,
      watchUrl,
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(watchUrl)) {
    return {
      provider: "direct",
      embedUrl: watchUrl,
      thumbnailUrl: null,
      watchUrl,
    };
  }

  return {
    provider: "external",
    embedUrl: null,
    thumbnailUrl: null,
    watchUrl,
  };
}

function iconForCategory(category: string, isVideo: boolean): EventIconName {
  if (isVideo) return "video";
  const lower = category.toLowerCase();
  if (lower.includes("sport") || lower.includes("athlet")) return "bolt";
  if (lower.includes("stem") || lower.includes("science")) return "flask";
  if (lower.includes("art") || lower.includes("culture")) return "palette";
  if (lower.includes("music") || lower.includes("perform")) return "music";
  if (lower.includes("book") || lower.includes("liter")) return "book";
  return "sparkles";
}

function mapPocketBaseEvent(
  record: PocketBaseEventRecord,
  index: number,
  baseUrl: string,
): EventItem {
  const title = stripHtml(record.title) || "Campus Event";
  const description = stripHtml(record.description);
  const category = stripHtml(record.category) || "Campus Traditions";
  const date = stripHtml(record.date);
  const year = stripHtml(record.year);
  const location = stripHtml(record.location);
  const rawVideoUrl =
    typeof record.videoUrl === "string" && record.videoUrl.trim()
      ? record.videoUrl
      : typeof record.video_url === "string"
        ? record.video_url
        : "";
  const videoUrl = normalizeExternalUrl(rawVideoUrl);
  const isVideo = Boolean(record.video || videoUrl);

  const uploadedImage = resolvePocketBaseFileUrl(
    EVENTS_COLLECTION,
    record.id,
    record.image,
    baseUrl,
  );
  const parsedVideo = isVideo ? parseVideoMedia(videoUrl) : null;
  const image = uploadedImage || parsedVideo?.thumbnailUrl || "";

  const dateLabel = [date, year && !date.includes(year) ? year : ""]
    .filter(Boolean)
    .join(" · ");

  const aspect = isVideo
    ? "aspect-video"
    : ASPECT_CYCLE[index % ASPECT_CYCLE.length];

  return {
    id: record.id,
    title,
    description,
    date,
    year,
    category,
    location: location || dateLabel || "AIS Doha Campus",
    image,
    alt: title,
    video: isVideo,
    videoUrl,
    badge: isVideo ? `${category} · Video` : category,
    badgeIcon: iconForCategory(category, isVideo),
    locationIcon: location ? "pin" : "calendar",
    tag: dateLabel || year || (isVideo ? "Video Highlight" : "AIS Event"),
    aspect,
    overlayFrom: "from-black/85",
    overlayVia: "via-black/35",
  };
}

/**
 * Fetches dynamic events from PocketBase `ais_events`. Falls back safely to
 * `FALLBACK_EVENTS` when PocketBase is unconfigured, unreachable, or empty.
 */
export async function fetchEvents(): Promise<EventItem[]> {
  const baseUrl = getPocketBaseUrl();
  if (!baseUrl) {
    return [...FALLBACK_EVENTS];
  }

  try {
    let result = await fetchPocketHost(
      `${baseUrl}/api/collections/${EVENTS_COLLECTION}/records?perPage=100&sort=-created`,
      {
        next: { revalidate: POCKETHOST_ISR_REVALIDATE_SECONDS },
      },
      {
        label: "events-pocketbase",
        timeoutMs: 8000,
        retryOnColdStart: true,
        retryOnTimeout: true,
        retryDelayMs: 1200,
      },
    );

    // PocketBase v0.23+ collections may omit the optional `created` autodate
    // field, causing `sort=-created` to return 400. Retry unsorted if so.
    if (!result.ok && result.status === 400) {
      result = await fetchPocketHost(
        `${baseUrl}/api/collections/${EVENTS_COLLECTION}/records?perPage=100`,
        {
          next: { revalidate: POCKETHOST_ISR_REVALIDATE_SECONDS },
        },
        {
          label: "events-pocketbase",
          timeoutMs: 8000,
          retryOnColdStart: true,
          retryOnTimeout: true,
          retryDelayMs: 1200,
        },
      );
    }

    if (!result.ok) {
      return [...FALLBACK_EVENTS];
    }

    const payload =
      (await result.response.json()) as PocketBaseListResponse<PocketBaseEventRecord>;
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (items.length === 0) {
      return [...FALLBACK_EVENTS];
    }

    return items.map((record, index) =>
      mapPocketBaseEvent(record, index, baseUrl),
    );
  } catch {
    return [...FALLBACK_EVENTS];
  }
}
