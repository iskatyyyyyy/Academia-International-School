import MeshBackground from "../components/mesh-background";
import SiteFooter from "../components/site-footer";
import SiteHeader from "../components/site-header";

export default function CampusLifeLoading() {
  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex-1 pt-28 md:pt-32" aria-busy="true" aria-label="Loading campus life moments">
        <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-6 md:py-16">
          <div className="mx-auto mb-12 max-w-3xl space-y-4 text-center">
            <div className="mx-auto h-7 w-56 animate-pulse rounded-full bg-white/60" />
            <div className="mx-auto h-11 w-72 animate-pulse rounded-2xl bg-forest/15 sm:w-96" />
            <div className="mx-auto h-5 w-full max-w-xl animate-pulse rounded-xl bg-forest/10" />
            <div className="flex flex-wrap justify-center gap-2.5 pt-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-9 w-28 animate-pulse rounded-full border border-white/60 bg-white/50"
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-3xl border border-white/50 bg-white/35 p-3 shadow-xl backdrop-blur-md"
              >
                <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-forest/10" />
                <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-3.5">
                  <div className="h-3.5 w-32 animate-pulse rounded-full bg-forest/10" />
                  <div className="h-5 w-20 animate-pulse rounded-full bg-white/60" />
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
