"use client";

import { useEffect } from "react";
import { ErrorStateView } from "@/components/errors/ErrorStateView";

function detectErrorCode(error: Error & { digest?: string; status?: number; statusCode?: number }): string {
  const allowed = new Set(["400", "401", "403", "404", "410", "429", "500", "501", "502", "503", "504", "505"]);
  const status = error.status ?? error.statusCode;
  if (status && allowed.has(String(status))) {
    return String(status);
  }
  const match = error.message?.match(/\b(400|401|403|404|410|429|500|501|502|503|504|505)\b/);
  return match ? match[1] : "500";
}

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; statusCode?: number };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-white text-ink">
      <ErrorStateView code={detectErrorCode(error)} onRetry={reset} />
    </main>
  );
}
