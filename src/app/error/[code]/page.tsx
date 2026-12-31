import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ErrorStateView } from "@/components/errors/ErrorStateView";

const ALLOWED_CODES = new Set([
  "400",
  "401",
  "403",
  "404",
  "405",
  "410",
  "429",
  "500",
  "501",
  "502",
  "503",
  "504",
  "505",
]);

type Props = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Помилка ${code}`,
  };
}

export default async function ErrorCodePage({ params }: Props) {
  const { code } = await params;
  if (!ALLOWED_CODES.has(code)) {
    notFound();
  }

  // 5xx error pages must remain static and independent of the database
  if (code.startsWith("5")) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <SiteHeader locale="uk" />
        <main className="flex-1">
          <ErrorStateView code={code} />
        </main>
      </div>
    );
  }

  return (
    <PublicChrome locale="uk">
      <ErrorStateView code={code} />
    </PublicChrome>
  );
}
