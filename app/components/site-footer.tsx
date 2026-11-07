import Image from "next/image";

const EXPLORE = [
  { href: "#top", label: "Home Page" },
  { href: "#programs", label: "Programs" },
  { href: "#admissions", label: "Enrollment Roadmap" },
  { href: "#campus", label: "Campus Gallery & Life" },
];

const ACADEMICS = [
  "Kindergarten",
  "Grade School",
  "Junior High School",
  "Senior High School",
  "Arabic & Islamic Studies",
];

const SOCIAL = [
  {
    label: "Facebook",
    path: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  },
  {
    label: "Instagram",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
  },
  {
    label: "LinkedIn",
    path: "M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z",
  },
];

const PIN = "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z";
const PHONE =
  "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z";
const MAIL = "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z";

function ContactRow({ d, children }: { d: string; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2">
      <svg
        className="mt-0.5 h-4 w-4 shrink-0 text-forest-200"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-forest-light bg-forest pb-12 pt-12 text-white/80 sm:mt-16 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center gap-4">
              <Image
                src="/academia-international-school.png"
                alt="Academia International School logo"
                width={499}
                height={500}
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
              <div>
                <h4 className="font-serif text-xl font-bold tracking-tight text-white">
                  Academia International
                </h4>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
                  Al-noor Educational Center
                </p>
              </div>
            </div>
            <p className="max-w-sm pt-2 text-sm leading-relaxed text-white/70">
              Fostering an inquisitive spirit, bilingual fluency, and moral integrity
              in students ages 4 to 11 across the state of Qatar. Accredited with
              international excellence.
            </p>
            <ul className="flex items-center gap-3 pt-2">
              {SOCIAL.map((item) => (
                <li key={item.label}>
                  <a
                    href="#contact"
                    aria-label={item.label}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d={item.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-serif text-base font-semibold text-white">Explore</h5>
            <ul className="space-y-2 text-xs">
              {EXPLORE.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-serif text-base font-semibold text-white">
              Academics
            </h5>
            <ul className="space-y-2 text-xs text-white/70">
              {ACADEMICS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-serif text-base font-semibold text-white">
              Doha Campus
            </h5>
            <div className="space-y-2.5 text-xs leading-relaxed text-white/70">
              <ContactRow d={PIN}>
                Bldg. 25, Street 623, Zone 43, Ahmed Bin Hazem St. Al Mamoura,
                Doha, Qatar
              </ContactRow>
              <ContactRow d={PHONE}>+974 3060 3366</ContactRow>
              <ContactRow d={MAIL}>info@academiaedu.org</ContactRow>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-center text-xs text-white/50 md:flex-row md:text-left">
          <p>
            © {new Date().getFullYear()} Academia International School (AIS) —
            Grade School Division. All rights reserved.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-6">
            <span>Ministry of Education &amp; Higher Education Licensed (Qatar)</span>
            <a href="#contact" className="transition-colors hover:text-white">
              Privacy Policy
            </a>
            <a href="#contact" className="transition-colors hover:text-white">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
