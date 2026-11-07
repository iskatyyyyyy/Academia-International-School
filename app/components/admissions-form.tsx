import Image from "next/image";
import { UNSPLASH } from "../lib/unsplash";

export function AdmissionsForm() {
  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-6 md:grid-cols-2">
      <div className="min-w-0 space-y-6 rounded-3xl border border-white/50 bg-white/40 p-5 shadow-xl backdrop-blur-md sm:p-7">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <Image
              src={UNSPLASH.advisor}
              alt="Fatima Al-Sulaiti, Admissions Counselor"
              fill
              sizes="64px"
              className="rounded-full border-2 border-white object-cover"
            />
            <span
              title="Online Now"
              className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white bg-emerald-500"
            />
          </div>
          <div>
            <span className="rounded-full border border-forest/15 bg-white/50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-forest uppercase">
              Admissions Lead
            </span>
            <h4 className="mt-1 font-serif text-lg font-bold text-forest">
              Fatima Al-Sulaiti
            </h4>
            <p className="text-xs text-forest/70">
              Primary Admissions Counselor
            </p>
          </div>
        </div>
        <p className="rounded-2xl border border-white/60 bg-white/40 p-3.5 text-xs leading-relaxed text-forest/70 italic">
          Choosing your child&apos;s primary school is a deeply personal
          journey. I&apos;m here to answer any questions regarding class
          availability, sibling discounts, and student readiness.
        </p>
        <a
          href="https://api.whatsapp.com/send?phone=97430603366&text=Hello%20Academia%20International%20School%2C%20I%20would%20like%20to%20inquire%20about%20Grade%20School%20Admissions"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex w-full items-center justify-center gap-2.5 rounded-full bg-forest px-4 py-3.5 text-xs font-bold text-white shadow-md transition hover:bg-forest-hover"
        >
          <svg
            className="h-4 w-4 fill-emerald-400 transition-transform group-hover:scale-110"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2z" />
          </svg>
          <span>WhatsApp Fast-Help Desk</span>
        </a>
        <dl className="space-y-2 border-t border-forest/10 pt-4 text-xs text-forest/70">
          <div className="flex items-center justify-between">
            <dt className="text-forest/70">Direct Office Line:</dt>
            <dd className="font-semibold text-forest">+974 3060 3366</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-forest/70">Working Hours:</dt>
            <dd className="font-semibold text-forest">
              Sun - Thu: 7:30 AM - 2:30 PM
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-forest/70">Campus Tours:</dt>
            <dd className="font-semibold text-forest">
              Tuesdays 9:00 AM
            </dd>
          </div>
        </dl>
      </div>

      <div className="min-w-0 space-y-3 rounded-3xl border border-white/50 bg-white/40 p-5 shadow-xl backdrop-blur-md sm:p-6">
        <h5 className="font-serif text-base font-bold text-forest">
          Tuition Breakdown (Annual)
        </h5>
        <dl className="space-y-2 text-xs">
          <div className="flex justify-between border-b border-forest/10 py-1">
            <dt className="text-forest/70">Kindergarten (KG 1 - 2)</dt>
            <dd className="font-bold text-forest">QAR 10,000</dd>
          </div>
          <div className="flex justify-between border-b border-forest/10 py-1">
            <dt className="text-forest/70">Lower Primary (Grades 1 - 3)</dt>
            <dd className="font-bold text-forest">QAR 10,000</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-forest/70">Upper Primary (Grades 4 - 5)</dt>
            <dd className="font-bold text-forest">QAR 10,000</dd>
          </div>
        </dl>
        <p className="text-[11px] text-forest/70 italic">
          *Payable across 3 school terms. Approved by Qatar Ministry of
          Education.
        </p>
      </div>
    </div>
  );
}
