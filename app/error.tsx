"use client";

import { RouteErrorFallback } from "./components/route-error-fallback";

export default function GlobalSegmentError({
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
      sectionLabel="Academia International School"
    />
  );
}
