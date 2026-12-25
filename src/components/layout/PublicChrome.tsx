import type { ReactNode } from "react";
import { getRepository } from "@/lib/db";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { FloatingContactButton } from "./FloatingContactButton";
import { SiteTracker } from "./SiteTracker";

export async function PublicChrome({
  children,
  locale = "uk",
}: {
  children: ReactNode;
  locale?: "en" | "uk";
}) {
  const clinic = await getRepository().getClinic();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {clinic.scheduleNotice?.trim() ? (
        <div className="bg-brand-navy px-4 py-2 text-center text-xs font-medium text-white">
          {clinic.scheduleNotice}
        </div>
      ) : null}
      <SiteHeader locale={locale} phone={clinic.phone} phoneHref={clinic.phoneHref} />
      <main className="flex-1">{children}</main>
      <SiteFooter locale={locale} clinic={clinic} />
      <FloatingContactButton locale={locale} />
      <SiteTracker />
    </div>
  );
}
