import type { Metadata } from "next";
import Image from "next/image";
import MeshBackground from "../components/mesh-background";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";
import { AdmissionFormWithSubmit } from "../components/admission-form-submit";
import { UNSPLASH } from "../lib/unsplash";

/**
 * Admissions view, ported from the Stitch export of the Admissions screen.
 *
 * The surrounding marketing surface still follows the export. The application
 * card is now the live six-step Pre-KG → Grade 12 form in
 * `components/admission-form.tsx`.
 */

export const metadata: Metadata = {
  title: "Admissions 2026/27 | Academia International School",
  description:
    "A supportive, transparent six-step Pre-KG to Grade 12 application process in Doha, Qatar.",
};

const ASSURANCES = [
  { label: "Rolling Admissions Open", icon: "clock" },
  { label: "Qatar MoEHE Accredited", icon: "verified" },
  { label: "Average Review Time: 48 Hours", icon: "speed" },
] as const;

const FAQS = [
  {
    q: "What are the age cut-off dates?",
    a: "As per Qatar MoEHE regulations, student birth dates are evaluated as of September 30th for the entering academic year.",
  },
  {
    q: "Is transportation provided across Doha?",
    a: "Yes, AIS operates air-conditioned, safety-monitored buses servicing West Bay, The Pearl, Lusail, Al Waab, and Al Rayyan.",
  },
] as const;

/** Inlined stand-ins for the export's Material Symbols ligatures. */
const ICON_PATHS: Record<string, string> = {
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  verified:
    "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  speed: "M13 10V3L4 14h7v7l9-11h-7z",
  upload: "M12 16V4m0 0l-4 4m4-4l4 4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2",
  shield: "M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z",
  arrow: "M5 12h14m0 0l-6-6m6 6l-6 6",
  chat: "M8 10h8M8 14h5M21 12a8 8 0 01-8 8H7l-4 3V12a8 8 0 018-8h2a8 8 0 018 8z",
  call: "M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z",
  mail: "M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm0 1l8 7 8-7",
  schedule:
    "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  chevron: "M6 9l6 6 6-6",
};

function Glyph({
  name,
  className = "h-4 w-4",
}: {
  name: keyof typeof ICON_PATHS;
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
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

export default function AdmissionsPage() {
  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex-1 pt-28 md:pt-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8">
          {/* Campus banner */}
          <div className="relative h-52 w-full overflow-hidden rounded-3xl shadow-md sm:h-64 md:h-72">
            <Image
              src="/AIS 16-cropped.png"
              alt="Academia International School campus in Doha, Qatar"
              fill
              priority
              sizes="(min-width: 1280px) 1280px, 100vw"
              quality={75}
              className="object-cover"
            />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-forest/90 via-forest/30 to-transparent p-5 text-white sm:p-8">
              <span className="mb-2 inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-100 backdrop-blur-md sm:text-[11px]">
                <span className="h-2 w-2 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
                Applications Underway • Fall Term 2026/27
              </span>
              <p className="font-serif text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
                Where World-Class Academics Meet Qatari Heritage
              </p>
            </div>
          </div>

          <section className="w-full py-8 md:py-10">
            <div className="mb-8 max-w-3xl sm:mb-10">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-forest backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-forest" />
                Academia International School • Admissions 2026/27
              </div>
              <h1 className="text-balance font-serif text-3xl font-bold leading-[1.15] tracking-tight text-forest sm:text-4xl md:text-5xl">
                Begin Your Child’s Journey with AIS
              </h1>
              <p className="mb-6 mt-4 text-sm leading-relaxed text-forest sm:text-base md:text-lg">
                A supportive, transparent six-step application process for
                Pre-KG through Grade 12 in Doha, Qatar. Choose the enrollment
                category first, and the form adapts to the grade-specific
                requirements. Designed to be completed in under 20 minutes.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 sm:gap-3">
                {ASSURANCES.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3 py-1.5 text-[11px] font-semibold text-forest shadow-sm backdrop-blur-sm sm:px-3.5 sm:text-xs"
                  >
                    <Glyph name={item.icon as "clock"} className="h-3.5 w-3.5 text-forest/70" />
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left: application form */}
              <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
                <AdmissionFormWithSubmit />
              </div>

              {/* Right: advisor and FAQs */}
              <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
                {/* Advisor */}
                <div className="rounded-3xl border border-white/50 bg-white/30 p-5 shadow-xl backdrop-blur-md sm:p-6">
                  <div className="mb-5 flex items-center gap-3 sm:gap-4">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/60 shadow-sm sm:h-16 sm:w-16">
                      <Image
                        src={UNSPLASH.advisor}
                        alt="Sarah Al-Mansoori, Senior Admissions Counselor at AIS Doha"
                        fill
                        sizes="64px"
                        quality={75}
                        className="object-cover"
                      />
                      <span className="absolute bottom-1 right-1 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    </div>
                    <div className="min-w-0">
                      <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 motion-safe:animate-ping" />
                        Online • Available Now
                      </span>
                      <h3 className="font-serif text-lg font-bold leading-snug text-forest">
                        Sarah Al-Mansoori
                      </h3>
                      <p className="text-xs font-medium leading-tight text-forest/80">
                        Senior Admissions Counselor &amp; Early Years Specialist
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 rounded-2xl border border-white/60 bg-white/50 p-4 backdrop-blur-sm">
                    <p className="font-serif text-xs italic leading-relaxed text-forest/90">
                      &quot;Marhaba! I am here to guide your family through every
                      stage of enrollment, bilingual assessments, and campus
                      tours.&quot;
                    </p>
                  </div>

                  <a
                    href="https://wa.me/97430603366"
                    rel="noopener noreferrer"
                    target="_blank"
                    className="mb-4 flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-md transition-all hover:bg-forest-hover"
                  >
                    <Glyph name="chat" className="h-4 w-4 text-emerald-300" />
                    <span>Fast Help via WhatsApp</span>
                  </a>

                  <div className="space-y-3 pt-2 text-xs text-forest/90">
                    <div className="flex items-center gap-2.5">
                      <Glyph name="call" className="h-3.5 w-3.5 text-forest" />
                      <span className="font-semibold">
                        +974 3060 3366
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Glyph name="mail" className="h-3.5 w-3.5 text-forest" />
                      <span className="font-semibold">
                        info@academiaedu.org
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Glyph
                        name="schedule"
                        className="mt-0.5 h-3.5 w-3.5 text-forest"
                      />
                      <span>Sunday – Thursday: 7:30 AM – 3:30 PM (AST)</span>
                    </div>
                  </div>
                </div>

                {/* FAQs */}
                <div className="rounded-3xl border border-white/50 bg-white/30 p-5 shadow-xl backdrop-blur-md sm:p-6">
                  <h4 className="mb-3 font-serif text-sm font-bold uppercase tracking-wider text-forest">
                    Admissions FAQs
                  </h4>
                  <div className="space-y-3 text-xs">
                    {FAQS.map((faq) => (
                      <details key={faq.q} className="group">
                        <summary className="flex list-none items-center justify-between gap-2 font-semibold text-forest">
                          <span>{faq.q}</span>
                          <Glyph
                            name="chevron"
                            className="h-3.5 w-3.5 shrink-0 text-forest transition-transform group-open:rotate-180"
                          />
                        </summary>
                        <p className="mt-2 pl-2 leading-relaxed text-forest/80">
                          {faq.a}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
