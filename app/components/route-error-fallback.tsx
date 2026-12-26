"use client";

import Link from "next/link";
import { useEffect } from "react";
import MeshBackground from "./mesh-background";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";

type RouteErrorFallbackProps = {
  error: Error & { digest?: string };
  retry?: () => void;
  reset: () => void;
  sectionLabel: string;
  title?: string;
  description?: string;
};

export function RouteErrorFallback({
  error,
  retry,
  reset,
  sectionLabel,
  title = "We ran into a temporary issue",
  description = "Our servers may be busy right now. Please try loading this page again in a moment, or reach our team directly by email.",
}: RouteErrorFallbackProps) {
  useEffect(() => {
    console.error(`[route-error] ${sectionLabel}:`, error);
  }, [error, sectionLabel]);

  const handleRetry = () => {
    if (typeof retry === "function") {
      retry();
    } else {
      reset();
    }
  };

  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex flex-1 items-center justify-center px-5 pb-20 pt-32 sm:px-6 md:pt-36">
        <div className="w-full max-w-xl rounded-3xl border border-white/55 bg-white/40 p-7 text-center shadow-xl backdrop-blur-md sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest">
            {sectionLabel}
          </span>
          <h1 className="mt-4 font-serif text-2xl font-bold text-forest sm:text-3xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-forest/80 sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-forest-hover"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-full border border-white/70 bg-white/60 px-6 py-3 text-sm font-semibold text-forest transition-colors hover:bg-white/85"
            >
              Return home
            </Link>
          </div>

          <p className="mt-6 border-t border-forest/10 pt-5 text-xs leading-relaxed text-forest/75">
            Need immediate assistance? Contact our admissions &amp;
            administration office at{" "}
            <a
              href="mailto:info@academiaedu.org"
              className="font-semibold text-forest underline underline-offset-4 hover:text-forest-hover"
            >
              info@academiaedu.org
            </a>
            .
          </p>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
