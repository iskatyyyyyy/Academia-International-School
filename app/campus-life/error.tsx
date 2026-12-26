"use client";

import { RouteErrorFallback } from "../components/route-error-fallback";

export default function CampusLifeError({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset: () => void;
}) {
  return (
    <RouteErrorFallback
      error={error}
      retry={retry}
      reset={reset}
      sectionLabel="Campus Life"
      title="Unable to load Campus Life right now"
    />
  );
}
