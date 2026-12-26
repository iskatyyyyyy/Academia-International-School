import Image from "next/image";

import { stripHtml } from "../lib/pocketbase/utils";
import {
  FALLBACK_PROGRAMS,
  type AcademicProgram,
} from "../lib/programs/pocketbase";

/**
 * Program content for the home page panel, backed by PocketBase `ais_programs`
 * with safe fallback to the curated local pathways so Home and /programs stay
 * synchronized.
 */
type ProgramsPanelProps = {
  /**
   * Section heading. Omit when the owning view already renders an h1 for this
   * content, so a page never ships two headings for the same thing.
   */
  heading?: string;
  /** Omit the eyebrow; the standalone view leads with its own h1 instead. */
  kicker?: string;
  /** Trailing "details" link, e.g. /programs or /#enrollment. */
  detailsHref: string;
  /** Destination for every card CTA. */
  ctaHref: string;
  /** Dynamic programs fetched from PocketBase `ais_programs`. */
  programs?: readonly AcademicProgram[];
};

export function ProgramsPanel({
  heading,
  kicker,
  detailsHref,
  ctaHref,
  programs = FALLBACK_PROGRAMS,
}: ProgramsPanelProps) {
  const items = programs.length > 0 ? programs : FALLBACK_PROGRAMS;
  const hasHeader = Boolean(heading || kicker);

  return (
    <section id="programs" className="scroll-mt-24 space-y-8">
      {hasHeader ? (
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            {kicker ? (
              <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-forest">
                {kicker}
              </span>
            ) : null}
            {heading ? (
              <h2 className="mt-3 text-balance font-serif text-3xl font-bold text-forest md:text-4xl">
                {heading}
              </h2>
            ) : null}
          </div>
          <a
            href={detailsHref}
            className="flex items-center gap-1.5 self-start text-xs font-bold text-forest hover:underline md:self-end"
          >
            View full curriculum details
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </a>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 xl:grid-cols-4">
        {items.map((program) => {
          const previewText = stripHtml(
            program.summary || program.description || "",
          );
          const previewTags = program.badges?.slice(0, 6);

          return (
            <article
              key={program.id}
              className="group flex min-w-0 flex-col justify-between rounded-3xl border border-white/50 bg-white/30 p-6 shadow-xl backdrop-blur-md transition-shadow hover:shadow-glass-lift sm:p-8"
            >
              <div className="space-y-4">
                <div className="relative mb-5 h-48 overflow-hidden rounded-2xl border border-white/40">
                  <Image
                    src={program.image}
                    alt={program.alt || program.title}
                    fill
                    sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
                    quality={75}
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {program.ageRange ? (
                    <span className="absolute right-3 top-3 rounded-full border border-white/30 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                      {program.ageRange}
                    </span>
                  ) : null}
                </div>
                <h3 className="font-serif text-2xl font-bold text-forest">
                  {program.title}
                </h3>
                {previewText ? (
                  <p className="text-sm leading-relaxed text-forest">
                    {previewText}
                  </p>
                ) : null}
                {previewTags && previewTags.length > 0 ? (
                  <ul className="flex flex-wrap gap-2 pt-2">
                    {previewTags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full border border-white/70 bg-white/60 px-2.5 py-1 text-xs font-semibold text-forest backdrop-blur-sm"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className="pt-6">
                <a
                  href={ctaHref}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-xs font-semibold text-white transition hover:bg-forest-hover"
                >
                  {program.cta}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
