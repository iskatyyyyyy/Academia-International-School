"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

import { stripHtml } from "../lib/pocketbase/utils";
import type { AcademicProgram } from "../lib/programs/pocketbase";

const DEFAULT_LEVELS = [
  "Kindergarten",
  "Grade School",
  "Junior High School",
  "Senior High School",
] as const;

function CheckIcon() {
  return (
    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-forest text-[10px] font-bold text-white">
      ✓
    </span>
  );
}

type ProgramsViewProps = {
  programs: readonly AcademicProgram[];
  retryMessage?: string;
};

/** Programs view body. Client-side only for the filter and modal state. */
export function ProgramsView({ programs, retryMessage }: ProgramsViewProps) {
  const [selectedTrack, setSelectedTrack] = useState<string>("All");
  const [activeModal, setActiveModal] = useState<AcademicProgram | null>(null);

  const filters = useMemo(() => {
    const present = new Set(
      programs.map((program) => program.level.trim()).filter(Boolean),
    );
    const orderedDefaults = DEFAULT_LEVELS.filter((level) =>
      present.has(level),
    );
    const extras = [...present].filter(
      (level) => !(DEFAULT_LEVELS as readonly string[]).includes(level),
    );
    return ["All", ...orderedDefaults, ...extras];
  }, [programs]);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal]);

  const visible =
    selectedTrack === "All"
      ? programs
      : programs.filter((program) => program.level === selectedTrack);

  return (
    <>
      <section className="mx-auto max-w-3xl text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-forest backdrop-blur-sm">
          <span className="inline-block h-2 w-2 rounded-full bg-forest motion-safe:animate-pulse" />
          Academics &amp; Curricula 2025–2026
        </span>
        <h1 className="text-balance font-serif text-3xl font-bold leading-[1.15] tracking-tight text-forest sm:text-4xl md:text-5xl lg:text-6xl">
          Educational Pathways
        </h1>
        <p className="mt-5 text-balance text-base leading-relaxed text-forest sm:text-lg">
          Structured inquiry, bilingual excellence, and individualized mentorship
          for every level, from Kindergarten through Senior High School in Doha.
        </p>

        {programs.length > 0 ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedTrack(filter)}
                aria-pressed={selectedTrack === filter}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  selectedTrack === filter
                    ? "bg-forest text-white shadow-sm"
                    : "border border-white/70 bg-white/60 text-forest backdrop-blur-sm hover:bg-white/80"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {programs.length === 0 ? (
        <div className="mx-auto mt-12 max-w-2xl rounded-3xl border border-white/50 bg-white/40 px-6 py-14 text-center shadow-xl backdrop-blur-md sm:px-10">
          {retryMessage ? (
            <p className="text-sm leading-relaxed text-forest sm:text-base">
              {retryMessage.replace("info@academiaedu.org.", "")}
              <a
                href="mailto:info@academiaedu.org"
                className="font-semibold underline underline-offset-4 hover:text-forest-hover"
              >
                info@academiaedu.org
              </a>
              .
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-forest sm:text-base">
              Academic programs are currently being updated. Please check back
              shortly or contact{" "}
              <a
                href="mailto:info@academiaedu.org"
                className="font-semibold underline underline-offset-4 hover:text-forest-hover"
              >
                info@academiaedu.org
              </a>
              .
            </p>
          )}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 items-stretch gap-6 sm:mt-14 md:mt-16 md:grid-cols-2 md:gap-8">
          {visible.map((program) => {
            const cleanDescription = program.description
              ? stripHtml(program.description)
              : "";
            const hasDetails = Boolean(
              program.badges?.length ||
                cleanDescription ||
                program.keyHighlights?.length ||
                program.classTime ||
                program.capacity,
            );
            const hasModal = Boolean(
              cleanDescription || program.keyHighlights?.length,
            );

            return (
              <article
                key={program.id}
                className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/50 bg-white/30 shadow-xl backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-glass-lift"
              >
                <div>
                  <div className="relative h-48 w-full overflow-hidden bg-sage-bg sm:h-56 md:h-64">
                    {program.image ? (
                      <Image
                        src={program.image}
                        alt={program.alt || program.title}
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        quality={75}
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-full w-full items-center justify-center bg-gradient-to-br from-forest/85 via-forest/70 to-emerald-950/90 text-white/20"
                      >
                        <svg
                          className="h-14 w-14"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                          />
                        </svg>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
                    {program.ageRange ? (
                      <span className="absolute right-4 top-4 rounded-full border border-white/30 bg-black/40 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        {program.ageRange}
                      </span>
                    ) : null}
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h2 className="font-serif text-2xl font-bold tracking-tight drop-shadow-xl">
                        {program.title}
                      </h2>
                      {program.tagline ? (
                        <p className="text-xs font-medium text-emerald-200 drop-shadow-lg">
                          {program.tagline}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {hasDetails ? (
                    <div className="p-5 sm:p-7">
                      {program.badges && program.badges.length > 0 ? (
                        <div className="mb-5 flex flex-wrap gap-1.5">
                          {program.badges.map((badge) => (
                            <span
                              key={badge}
                              className="rounded-full border border-white/70 bg-white/60 px-3 py-1 text-xs font-semibold text-forest backdrop-blur-sm"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {cleanDescription ? (
                        <p className="mb-6 text-sm leading-relaxed text-forest">
                          {cleanDescription}
                        </p>
                      ) : null}

                      {program.keyHighlights &&
                      program.keyHighlights.length > 0 ? (
                        <div className="mb-5 border-t border-white/60 pt-5">
                          <span className="mb-3 block text-[11px] font-bold uppercase tracking-wider text-forest/70">
                            Core Learning Highlights
                          </span>
                          <ul className="space-y-2.5">
                            {program.keyHighlights.map((highlight) => (
                              <li
                                key={highlight}
                                className="flex items-start gap-2.5 text-xs leading-snug text-forest sm:text-sm"
                              >
                                <CheckIcon />
                                <span>{stripHtml(highlight)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {program.classTime || program.capacity ? (
                        <div className="space-y-1.5 rounded-2xl border border-white/60 bg-white/40 p-3.5 text-xs text-forest backdrop-blur-sm">
                          {program.classTime ? (
                            <div className="flex items-center justify-between gap-4">
                              <span className="font-medium text-forest/70">
                                Daily Schedule:
                              </span>
                              <span className="font-semibold">
                                {program.classTime}
                              </span>
                            </div>
                          ) : null}
                          {program.capacity ? (
                            <div className="flex items-center justify-between gap-4">
                              <span className="font-medium text-forest/70">
                                Cohort Limit:
                              </span>
                              <span className="font-semibold">
                                {program.capacity}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {hasModal ? (
                  <div className={hasDetails ? "p-7 pt-0" : "p-7"}>
                    <button
                      type="button"
                      onClick={() => setActiveModal(program)}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-forest-hover hover:shadow-md"
                    >
                      Explore {program.title} Curriculum
                      <svg
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M14 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {activeModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeModal.title} curriculum`}
          onClick={() => setActiveModal(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/60 bg-white/90 p-6 shadow-2xl backdrop-blur-xl md:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/70 font-bold text-forest transition-colors hover:bg-white"
              aria-label="Close"
            >
              ✕
            </button>
            <h2 className="pr-8 font-serif text-2xl font-bold text-forest md:text-3xl">
              {activeModal.title} Curriculum
            </h2>
            {activeModal.ageRange ? (
              <p className="mb-3 mt-1 text-xs font-semibold uppercase tracking-wider text-forest/70">
                {activeModal.ageRange}
              </p>
            ) : null}
            {activeModal.description ? (
              <p className="mb-6 text-sm text-forest">
                {stripHtml(activeModal.description)}
              </p>
            ) : null}
            {activeModal.keyHighlights &&
            activeModal.keyHighlights.length > 0 ? (
              <div className="mb-6 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-forest/70">
                  Program Details
                </h3>
                {activeModal.keyHighlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-center gap-2 rounded-xl border border-white/60 bg-white/50 p-2.5 text-sm text-forest backdrop-blur-sm"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-forest" />
                    <span>{stripHtml(highlight)}</span>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-full rounded-full bg-forest py-3 text-xs font-semibold text-white transition-all hover:bg-forest-hover"
            >
              Close Overview
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
