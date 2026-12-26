import type { Metadata } from "next";
import MeshBackground from "../components/mesh-background";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";
import CampusLifeView from "../components/campus-life-view";
import { fetchEvents } from "../lib/events/pocketbase";

/**
 * Campus Life & Events route. Fetches dynamic media from PocketBase
 * `ais_events` on the server with automatic ISR revalidation and a safe
 * fallback to the curated campus moments if PocketBase is empty or unreachable.
 */

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Campus Life | Academia International School",
  description:
    "Collaborative discovery, athletic milestones, creative expression, and lifelong friendships at our Doha campus.",
};

export default async function CampusLifePage() {
  const events = await fetchEvents();

  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex-1 pt-28 md:pt-32">
        <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-6 md:py-16">
          <CampusLifeView events={events} />
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
