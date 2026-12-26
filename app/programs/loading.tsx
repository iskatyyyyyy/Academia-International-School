import MeshBackground from "../components/mesh-background";
import SiteFooter from "../components/site-footer";
import SiteHeader from "../components/site-header";

export default function ProgramsLoading() {
  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex-1 pt-28 md:pt-36" aria-busy="true" aria-label="Loading academic programs">
        <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-6 md:pb-32">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <div className="mx-auto h-7 w-56 animate-pulse rounded-full bg-white/60" />
            <div className="mx-auto h-11 w-72 animate-pulse rounded-2xl bg-forest/15 sm:w-96" />
            <div className="mx-auto h-5 w-full max-w-xl animate-pulse rounded-xl bg-forest/10" />
            <div className="flex flex-wrap justify-center gap-2.5 pt-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-9 w-28 animate-pulse rounded-full border border-white/60 bg-white/50"
                />
              ))}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:mt-16 md:grid-cols-2 md:gap-8">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-3xl border border-white/50 bg-white/35 shadow-xl backdrop-blur-md"
              >
                <div className="h-56 w-full animate-pulse bg-forest/10 md:h-64" />
                <div className="space-y-4 p-6 sm:p-7">
                  <div className="flex gap-2">
                    <div className="h-6 w-24 animate-pulse rounded-full bg-white/65" />
                    <div className="h-6 w-20 animate-pulse rounded-full bg-white/65" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-full animate-pulse rounded bg-forest/10" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-forest/10" />
                  </div>
                  <div className="h-11 w-full animate-pulse rounded-full bg-forest/15" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
