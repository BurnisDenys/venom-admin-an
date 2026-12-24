"use client";

import { ErrorStateView } from "@/components/errors/ErrorStateView";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="uk">
      <body className="bg-white text-ink antialiased">
        <ErrorStateView code="500" onRetry={reset} />
      </body>
    </html>
  );
}
