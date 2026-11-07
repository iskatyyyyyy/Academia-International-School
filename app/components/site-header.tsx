"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Transparent overlay navigation.
 *
 * The bar is `fixed top-0 z-50 w-full` on a transparent, borderless and
 * shadowless wrapper, so it stays visible as a floating track while scrolling
 * instead of occupying flow height, and it carries no background, blur or
 * shadow of its own — the hero's top haze (`from-white/50`) is what keeps the
 * forest-green wordmark legible over the photograph, while the link cluster
 * sits in its own white pill. Each page's `pt-*` on <main> is the breathing
 * room under the overlay.
 *
 * Rendered colors use the app's `forest` / `forest-hover` tokens, which are the
 * same #0B3B24 the export hardcoded, to stay consistent with the rest of the
 * design system.
 *
 * The desktop link row and the "Enroll now" CTA are intentionally always
 * rendered. Only the viewport breakpoints decide whether they are visible; the
 * current route never removes them. The mobile drawer repeats every link plus
 * the CTA so no action is lost on small screens.
 */

const NAV = [
  { id: "home", label: "Home", href: "/" },
  { id: "programs", label: "Programs", href: "/programs" },
  { id: "about", label: "About AIS", href: "/about" },
  { id: "admissions", label: "Admissions", href: "/admissions" },
  { id: "campus", label: "Campus Life", href: "/campus-life" },
  { id: "contact", label: "Contact", href: "/contact" },
] as const;

const ArrowRight = (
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
      strokeWidth="2.5"
      d="M14 5l7 7m0 0l-7 7m7-7H3"
    />
  </svg>
);

export default function SiteHeader() {
  // The drawer is open for exactly one pathname. Deriving `menuOpen` from the
  // current route means navigation closes it automatically, with no effect.
  const [menuOpenForPath, setMenuOpenForPath] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const pathname = usePathname();
  const menuOpen = menuOpenForPath === pathname;

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      if (scrollY < 50) {
        setIsVisible(true);
      } else if (scrollY > lastScrollY) {
        setIsVisible(false);
      } else if (scrollY < lastScrollY) {
        setIsVisible(true);
      }
      setLastScrollY(scrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  return (
    <header
      className={`fixed top-0 left-0 z-50 w-full transition-all duration-300 ease-in-out ${isVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"} bg-transparent pb-2 pt-3 sm:pt-4`}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-3 transition-all duration-300 sm:gap-4 lg:gap-5"
          >
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white sm:h-16 sm:w-16 lg:h-20 lg:w-20">
              <Image
                src="/academia-international-school.png"
                alt="Academia International School logo"
                width={800}
                height={800}
                sizes="(min-width: 1024px) 80px, (min-width: 640px) 64px, 56px"
                className="h-full w-full scale-[1.15] object-cover"
              />
            </span>
            <span className="hidden min-w-0 xl:block">
              <span className="block truncate font-serif text-base font-bold leading-none tracking-tight text-forest sm:text-lg lg:text-xl">
                Academia International
              </span>
              <span className="mt-1 block truncate text-[10px] font-semibold uppercase tracking-widest text-forest sm:text-xs">
                Al-noor Educational Center
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden shrink-0 items-center rounded-full border border-white/30 bg-white/40 px-1.5 py-1.5 shadow-sm backdrop-blur-md md:flex lg:px-2"
          >
            {NAV.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "rounded-full bg-[#004d36] px-2.5 py-2 text-xs font-medium text-white transition-all duration-300 ease-in-out hover:scale-105 hover:bg-[#003b29] hover:shadow-md active:scale-95 lg:px-4 lg:text-sm"
                      : "rounded-full px-2.5 py-2 text-xs font-medium text-green-900 transition-all duration-300 ease-in-out hover:scale-105 hover:bg-white/20 active:scale-95 lg:px-4 lg:text-sm"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/admissions"
            className="hidden shrink-0 items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-300 hover:scale-[1.02] hover:bg-forest-hover hover:shadow-md lg:flex"
          >
            Enroll now
            {ArrowRight}
          </Link>

          <button
            type="button"
            onClick={() =>
              setMenuOpenForPath((current) =>
                current === pathname ? null : pathname,
              )
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="shrink-0 rounded-xl border border-white/70 bg-white/80 p-2 text-forest shadow-sm backdrop-blur-md md:hidden"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Mobile"
            className="mt-2 max-h-[calc(100dvh_-_6rem)] space-y-1 overflow-y-auto rounded-3xl border border-white/50 bg-white/95 p-2 shadow-float backdrop-blur-xl md:hidden"
          >
            {NAV.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpenForPath(null)}
                  className={
                    isActive
                      ? "block w-full rounded-full bg-[#004d36] px-4 py-2.5 text-left text-sm font-medium text-white transition-colors"
                      : "block w-full rounded-full px-4 py-2.5 text-left text-sm font-medium text-forest transition-colors hover:bg-green-50/50 hover:text-green-900 hover:pl-6"
                  }
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/admissions"
              onClick={() => setMenuOpenForPath(null)}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-hover"
            >
              Enroll now
              {ArrowRight}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
