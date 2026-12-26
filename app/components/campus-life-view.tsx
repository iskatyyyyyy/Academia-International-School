"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  FALLBACK_EVENTS,
  parseVideoMedia,
  type EventIconName,
  type EventItem,
} from "../lib/events/pocketbase";

const DEFAULT_CATEGORIES = [
  "Arts & Culture",
  "STEM & Innovation",
  "Sports & Wellness",
  "Campus Traditions",
] as const;

/** Badge & metadata icon paths. */
const ICONS: Record<EventIconName, string> = {
  bolt: "M13 10V3L4 14h7v7l9-11h-7z",
  flask:
    "M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z",
  sparkles:
    "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
  book: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  palette:
    "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01",
  music:
    "M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3",
  calendar:
    "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  pin: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  image:
    "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  building:
    "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  video:
    "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
};

function Glyph({
  name,
  className = "h-4 w-4",
}: {
  name: EventIconName;
  className?: string;
}) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

function PlayIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5.14v14l11-7-11-7z" />
    </svg>
  );
}

function ExternalLinkIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
    </svg>
  );
}

type CampusLifeViewProps = {
  events?: readonly EventItem[];
};

export default function CampusLifeView({
  events = FALLBACK_EVENTS,
}: CampusLifeViewProps) {
  const items = events.length > 0 ? events : FALLBACK_EVENTS;

  const [filter, setFilter] = useState<string>("All Moments");
  const [selectedYear, setSelectedYear] = useState<string>("All Years");
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);

  const categories = useMemo(() => {
    const present = new Set(
      items.map((item) => item.category.trim()).filter(Boolean),
    );
    const orderedDefaults = DEFAULT_CATEGORIES.filter((cat) => present.has(cat));
    const extras = [...present].filter(
      (cat) => !(DEFAULT_CATEGORIES as readonly string[]).includes(cat),
    );
    return ["All Moments", ...orderedDefaults, ...extras];
  }, [items]);

  const years = useMemo(() => {
    const unique = [
      ...new Set(items.map((item) => item.year.trim()).filter(Boolean)),
    ].sort((a, b) => b.localeCompare(a));
    return unique;
  }, [items]);

  useEffect(() => {
    if (!activeEvent) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveEvent(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeEvent]);

  const visible = items.filter((moment) => {
    const matchesCategory =
      filter === "All Moments" || moment.category === filter;
    const matchesYear =
      selectedYear === "All Years" || moment.year === selectedYear;
    return matchesCategory && matchesYear;
  });

  const activeVideo =
    activeEvent && activeEvent.video && activeEvent.videoUrl
      ? parseVideoMedia(activeEvent.videoUrl)
      : null;

  return (
    <>
      <header className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/60 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-forest backdrop-blur-md sm:text-xs">
          <span className="h-2 w-2 shrink-0 rounded-full bg-forest motion-safe:animate-pulse" />
          <span>CAMPUS LIFE &amp; STUDENT EXPERIENCES • DOHA</span>
        </div>

        <h1 className="mb-5 text-balance font-serif text-3xl font-bold leading-[1.15] tracking-tight text-forest sm:text-4xl md:text-5xl lg:text-6xl">
          Community &amp; Growth
        </h1>

        <p className="mx-auto max-w-2xl text-base leading-relaxed text-forest/80 md:text-lg">
          Every day at AIS Grade School unfolds through collaborative discovery,
          joyful athletic milestones, creative expression, and lifelong
          friendships under the Doha sun.
        </p>

        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-2.5"
          role="group"
          aria-label="Filter campus life moments by category"
        >
          {categories.map((option) => {
            const active = filter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={active}
                className={`rounded-full px-5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-forest text-white shadow-md"
                    : "border border-white/60 bg-white/50 text-forest shadow-sm backdrop-blur-sm hover:border-forest/30 hover:bg-white/70"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {years.length > 1 ? (
          <div
            className="mt-3 flex flex-wrap items-center justify-center gap-2"
            role="group"
            aria-label="Filter campus life moments by year"
          >
            {["All Years", ...years].map((year) => {
              const active = selectedYear === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => setSelectedYear(year)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition-all ${
                    active
                      ? "bg-forest/90 text-white shadow-sm"
                      : "border border-white/60 bg-white/40 text-forest/80 backdrop-blur-sm hover:bg-white/70"
                  }`}
                >
                  {year}
                </button>
              );
            })}
          </div>
        ) : null}
      </header>

      {/* Multi-column CSS columns for true masonry natural height flow. */}
      {visible.length === 0 ? (
        <div className="mx-auto max-w-md rounded-3xl border border-white/50 bg-white/40 p-8 text-center shadow-lg backdrop-blur-md">
          <p className="font-serif text-lg font-bold text-forest">
            No events match this filter
          </p>
          <p className="mt-1 text-xs text-forest/75">
            Try selecting a different category or year to explore more campus
            moments.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("All Moments");
              setSelectedYear("All Years");
            }}
            className="mt-4 rounded-full bg-forest px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-forest-hover"
          >
            Reset Filters
          </button>
        </div>
      ) : (
      <div className="columns-1 gap-8 space-y-8 md:columns-2 lg:columns-3">
        {visible.map((moment) => {
          const videoMedia =
            moment.video && moment.videoUrl
              ? parseVideoMedia(moment.videoUrl)
              : null;
          const isFacebookVideo = videoMedia?.provider === "facebook";

          return (
            <article
              key={moment.id}
              className="group mb-8 break-inside-avoid rounded-3xl border border-white/50 bg-white/30 p-3 shadow-xl backdrop-blur-md transition-all duration-300 hover:border-white/70 hover:bg-white/40 hover:shadow-glass-lift"
            >
              <button
                type="button"
                onClick={() => setActiveEvent(moment)}
                className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 rounded-2xl"
                aria-label={
                  videoMedia
                    ? `Play video: ${moment.title}`
                    : `View details: ${moment.title}`
                }
              >
                <div
                  className={`relative overflow-hidden rounded-2xl bg-forest/90 ${moment.aspect}`}
                >
                  {moment.image ? (
                    <Image
                      src={moment.image}
                      alt={moment.alt}
                      fill
                      sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 90vw"
                      quality={75}
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-forest via-forest-hover to-emerald-950" />
                  )}

                  {videoMedia ? (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                        <PlayIcon className="ml-0.5 h-6 w-6" />
                      </span>
                    </div>
                  ) : null}

                  <div
                    className={`absolute inset-0 flex flex-col justify-end bg-gradient-to-t ${moment.overlayFrom} ${moment.overlayVia} to-transparent p-6 text-white`}
                  >
                    <span className="mb-2 inline-flex w-max items-center gap-1.5 rounded-full border border-white/20 bg-white/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 backdrop-blur-md">
                      <Glyph name={moment.badgeIcon} className="h-3 w-3" />
                      {moment.badge}
                    </span>
                    <h2 className="font-serif text-2xl font-bold leading-snug tracking-tight text-white">
                      {moment.title}
                    </h2>
                    {moment.description ? (
                      <p className="mt-1 line-clamp-2 text-xs font-light leading-relaxed text-white/80">
                        {moment.description}
                      </p>
                    ) : null}
                  </div>
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-3.5 text-xs text-forest/80">
                <span className="flex min-w-0 items-center gap-1.5 font-medium">
                  <Glyph
                    name={moment.locationIcon}
                    className="h-3.5 w-3.5 shrink-0 text-forest"
                  />
                  <span className="truncate">{moment.location}</span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {isFacebookVideo && videoMedia ? (
                    <a
                      href={videoMedia.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-[10px] font-semibold text-white transition-colors hover:bg-forest-hover"
                    >
                      <span>Facebook</span>
                      <ExternalLinkIcon className="h-2.5 w-2.5" />
                    </a>
                  ) : null}
                  <span className="shrink-0 rounded-full border border-white/60 bg-white/50 px-2.5 py-0.5 text-[10px] font-semibold text-forest backdrop-blur-sm">
                    {moment.tag}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}

      {activeEvent ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activeEvent.title}
          onClick={() => setActiveEvent(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/60 bg-white/95 p-5 shadow-2xl backdrop-blur-xl sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveEvent(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-sm font-bold text-forest shadow-sm transition-colors hover:bg-white"
              aria-label="Close event preview"
            >
              ✕
            </button>

            <div className="mb-4 pr-10">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/10 px-3 py-1 text-[11px] font-semibold text-forest">
                  <Glyph name={activeEvent.badgeIcon} className="h-3 w-3" />
                  {activeEvent.category}
                </span>
                {activeEvent.date || activeEvent.year ? (
                  <span className="rounded-full border border-forest/15 bg-white/70 px-3 py-1 text-[11px] font-semibold text-forest/80">
                    {[
                      activeEvent.date,
                      activeEvent.year &&
                      !activeEvent.date.includes(activeEvent.year)
                        ? activeEvent.year
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                ) : null}
              </div>
              <h2 className="font-serif text-2xl font-bold text-forest sm:text-3xl">
                {activeEvent.title}
              </h2>
              {activeEvent.location ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-forest/75">
                  <Glyph
                    name={activeEvent.locationIcon}
                    className="h-3.5 w-3.5 text-forest"
                  />
                  {activeEvent.location}
                </p>
              ) : null}
            </div>

            {activeVideo ? (
              <div className="space-y-3">
                {activeVideo.provider === "youtube" && activeVideo.embedUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-md">
                    <iframe
                      src={activeVideo.embedUrl}
                      title={activeEvent.title}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : activeVideo.provider === "facebook" &&
                  activeVideo.embedUrl ? (
                  <>
                    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-md">
                      <iframe
                        src={activeVideo.embedUrl}
                        title={activeEvent.title}
                        className="h-full w-full border-0"
                        scrolling="no"
                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>
                    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-forest/15 bg-forest/5 p-3.5 sm:flex-row sm:items-center">
                      <p className="text-xs text-forest/80">
                        Having trouble playing the embedded Facebook video? Open
                        it directly on Facebook.
                      </p>
                      <a
                        href={activeVideo.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-forest-hover"
                      >
                        <span>Watch on Facebook</span>
                        <ExternalLinkIcon />
                      </a>
                    </div>
                  </>
                ) : activeVideo.provider === "direct" &&
                  activeVideo.embedUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-md">
                    <video
                      src={activeVideo.embedUrl}
                      poster={activeEvent.image || undefined}
                      controls
                      autoPlay
                      className="h-full w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-forest/15 bg-forest/5 p-8 text-center">
                    <p className="text-sm text-forest/80">
                      This video opens in an external player.
                    </p>
                    <a
                      href={activeVideo.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-forest-hover"
                    >
                      <span>Watch Video</span>
                      <ExternalLinkIcon />
                    </a>
                  </div>
                )}

                {activeVideo.provider === "youtube" ? (
                  <div className="flex justify-end">
                    <a
                      href={activeVideo.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
                    >
                      <span>Watch on YouTube</span>
                      <ExternalLinkIcon />
                    </a>
                  </div>
                ) : null}
              </div>
            ) : activeEvent.image ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-sage-bg shadow-md">
                <Image
                  src={activeEvent.image}
                  alt={activeEvent.alt}
                  fill
                  sizes="(min-width: 768px) 720px, 95vw"
                  quality={75}
                  className="object-cover"
                />
              </div>
            ) : null}

            {activeEvent.description ? (
              <p className="mt-4 text-sm leading-relaxed text-forest/90">
                {activeEvent.description}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <section className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl border border-white/50 bg-white/30 p-6 shadow-xl backdrop-blur-md sm:p-8 md:flex-row md:p-10">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/60 px-3 py-1 text-xs font-semibold text-forest backdrop-blur-sm">
            <span>EXPERIENCE AIS IN PERSON</span>
          </div>
          <h2 className="text-balance font-serif text-2xl font-bold tracking-tight text-forest md:text-3xl">
            Book a Guided Family Discovery Walkthrough
          </h2>
          <p className="text-sm leading-relaxed text-forest/80">
            Walk our sunlit shaded courtyards, observe our active bilingual
            inquiry classrooms, and speak with our Head of Primary and admissions
            counselors.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row md:w-auto">
          <Link
            href="/admissions"
            className="rounded-full bg-forest px-6 py-3.5 text-center text-xs font-semibold tracking-wide text-white shadow-md transition-all hover:bg-forest-hover"
          >
            SCHEDULE CAMPUS VISIT
          </Link>
          <Link
            href="/#contact"
            className="rounded-full border border-white/60 bg-white/50 px-6 py-3.5 text-center text-xs font-semibold tracking-wide text-forest backdrop-blur-sm transition-all hover:bg-white/70"
          >
            VIEW ACADEMIC CALENDAR
          </Link>
        </div>
      </section>
    </>
  );
}
