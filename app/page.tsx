import Link from "next/link";
import SiteHeader from "./components/site-header";
import SiteFooter from "./components/site-footer";
import MeshBackground from "./components/mesh-background";
import { ProgramsPanel } from "./components/programs-panel";
import { GalleryCarousel } from "./components/gallery-carousel";
import { HeroSlideshow } from "./components/hero-slideshow";
import { AdmissionsForm } from "./components/admissions-form";
import { fetchPrograms } from "./lib/programs/pocketbase";

export const revalidate = 300;

const STATS = [
  { value: "1 : 8", label: "Teacher-Student Ratio" },
  { value: "35+", label: "Nationalities Represented" },
  { value: "100%", label: "Inquiry-Based Learning" },
  { value: "IB Primary", label: "Candidate School" },
];

const ArrowRight = (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.5"
      d="M14 5l7 7m0 0l-7 7m7-7H3"
    />
  </svg>
);

export default async function Home() {
  const programs = await fetchPrograms();

  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main id="top" className="flex-1">
        {/* Edge-to-edge hero */}
        <div className="relative flex min-h-[520px] items-center justify-center overflow-hidden pb-20 pt-24 sm:min-h-[600px] sm:pb-24 lg:min-h-[700px] lg:pb-32">
          <HeroSlideshow />
          {/* A light haze off the top edge, not a full-screen scrim. The glass
              header and the glass headline card both need a light field to hold
              forest-green type over a photograph. */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />

          <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6">
            {/* Local bloom behind the card. The card is sheer by design, so this
                is what keeps forest-green type above 4.5:1 over an arbitrary
                photograph: it lifts the pixels the text sits on and leaves the
                rest of the image untouched. */}
            <div
              aria-hidden="true"
              className="mesh-blob pointer-events-none absolute -inset-x-6 -inset-y-10 [--blob-color:#ffffffbf]"
            />
            <div className="relative space-y-4 rounded-3xl border border-white/60 bg-white/30 p-6 shadow-float backdrop-blur-md sm:p-8 md:p-10">
              <span className="inline-block rounded-full border border-forest/15 bg-forest/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-forest">
                Welcome to AIS Primary Campus • Qatar
              </span>
              <h1 className="text-balance font-serif text-3xl font-bold leading-tight text-forest sm:text-4xl md:text-5xl lg:text-6xl">
                Nurturing Curiosity.
                <br />
                <span className="font-normal italic">Building Foundations.</span>
              </h1>
              <p className="mx-auto max-w-2xl text-balance text-sm font-light leading-relaxed text-forest/70 sm:text-base md:text-lg">
                An inspiring primary education environment in Doha where inquiry,
                holistic character, and international excellence thrive side by side.
              </p>
              <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <a
                  href="#admissions"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:scale-105 hover:bg-forest-hover sm:w-auto sm:px-8"
                >
                  Begin Enrollment
                  {ArrowRight}
                </a>
                <a
                  href="#programs"
                  className="w-full rounded-full border border-white/70 bg-white/60 px-6 py-3.5 text-center text-sm font-semibold text-forest backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:w-auto sm:px-8"
                >
                  Explore Programs
                </a>
              </div>
            </div>
          </div>

          {/* Floating stats bar */}
          <div className="absolute bottom-6 left-1/2 hidden w-11/12 max-w-5xl -translate-x-1/2 lg:block">
            <dl className="grid grid-cols-4 divide-x divide-white/50 rounded-2xl border border-white/60 bg-white/75 p-4 text-center shadow-float backdrop-blur-xl">
              {STATS.map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-serif text-2xl font-bold text-forest">
                    {stat.value}
                  </dd>
                  <dd className="text-xs font-medium text-forest/70">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:space-y-20 sm:px-6 sm:py-16 md:space-y-28 md:py-24">
          <ProgramsPanel
            heading="Our Programs"
            kicker="Academic Pathways"
            detailsHref="/programs"
            ctaHref="#admissions"
            programs={programs}
          />

          {/* Campus highlights */}
          <section id="campus" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-semibold text-forest">
                  Life at Academia
                </span>
                <h2 className="mt-2 text-balance font-serif text-2xl font-bold text-forest sm:text-3xl md:text-4xl">
                  Campus Highlights &amp; Smiling Faces
                </h2>
              </div>
              <Link
                href="/campus-life"
                className="hidden rounded-full border border-white/60 bg-white/40 px-5 py-2 text-xs font-semibold text-forest backdrop-blur-md transition hover:bg-white/60 sm:inline-flex"
              >
                View Full Gallery
              </Link>
            </div>

            <GalleryCarousel />
          </section>

          <section id="admissions" className="scroll-mt-24">
            <AdmissionsForm />
          </section>

          <section id="contact" className="scroll-mt-24">
            <div className="overflow-hidden rounded-3xl border border-white/50 bg-white/40 shadow-xl backdrop-blur-md">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="space-y-5 p-6 sm:p-8 md:p-10 lg:col-span-7">
                  <span className="inline-flex rounded-full bg-forest/10 px-4 py-1.5 text-xs font-semibold text-forest">
                    Get in Touch
                  </span>
                  <div className="space-y-2">
                    <h2 className="text-balance font-serif text-2xl font-bold text-forest md:text-3xl">
                      Connect with AIS Administration
                    </h2>
                    <p className="max-w-xl text-sm leading-relaxed text-forest/70">
                      Our Al Mamoura administration team is available for
                      admissions guidance, campus visits, and general enquiries.
                    </p>
                  </div>

                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/60 bg-white/40 p-4">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-forest/60">
                        Visit
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-forest">
                        Bldg. 25, Street 623, Zone 43, Ahmed Bin Hazem St. Al
                        Mamoura, Doha, Qatar
                      </dd>
                    </div>
                    <div className="rounded-2xl border border-white/60 bg-white/40 p-4">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-forest/60">
                        Call
                      </dt>
                      <dd className="mt-1 text-xs font-semibold text-forest">
                        +974 3060 3366
                      </dd>
                      <dt className="mt-3 text-[11px] font-bold uppercase tracking-wider text-forest/60">
                        Email
                      </dt>
                      <dd className="mt-1 text-xs font-semibold text-forest">
                        info@academiaedu.org
                      </dd>
                    </div>
                    <div className="rounded-2xl border border-white/60 bg-white/40 p-4 sm:col-span-2">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-forest/60">
                        Office hours
                      </dt>
                      <dd className="mt-1 text-xs text-forest">
                        Sunday – Thursday, 7:30 AM – 3:30 PM (AST)
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col justify-between gap-6 border-t border-white/60 bg-forest p-6 text-white sm:p-8 md:p-10 lg:col-span-5 lg:border-l lg:border-t-0">
                  <div className="space-y-3">
                    <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                      Contact Directory
                    </span>
                    <h3 className="font-serif text-2xl font-bold leading-snug">
                      Prefer to speak with a person?
                    </h3>
                    <p className="text-sm leading-relaxed text-white/75">
                      Reach the right department directly, including admissions,
                      academic coordination, finance, and campus tours.
                    </p>
                  </div>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-forest shadow-sm transition hover:bg-emerald-50"
                  >
                    View Contact Details
                    {ArrowRight}
                  </Link>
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
