"use client";

import { RouteErrorFallback } from "../components/route-error-fallback";

export default function ProgramsError({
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
      sectionLabel="Academic Programs"
      title="Unable to load Academic Programs right now"
    />
  );
}
