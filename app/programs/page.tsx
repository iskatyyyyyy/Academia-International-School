import type { Metadata } from "next";
import MeshBackground from "../components/mesh-background";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";
import { ProgramsView } from "../components/programs-view";
import { fetchProgramsWithStatus } from "../lib/programs/pocketbase";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Programs | Academia International School",
  description:
    "Explore the Kindergarten, Grade School, Junior High School, and Senior High School pathways at Academia International School in Doha — curriculum, class times, and cohort details.",
};

export default async function ProgramsPage() {
  const { programs, retryMessage } = await fetchProgramsWithStatus();

  return (
    <>
      <MeshBackground />
      <SiteHeader />

      <main className="flex-1 pt-28 md:pt-36">
        <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-6 md:pb-32">
          <ProgramsView programs={programs} retryMessage={retryMessage} />
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
