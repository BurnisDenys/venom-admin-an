import type { MetadataRoute } from "next";
import { getRepository } from "@/lib/db";
import { resolveCanonicalBase } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const clinic = await getRepository().getClinic();
  const base = resolveCanonicalBase(clinic.seoCanonicalBase);

  if (clinic.seoRobotsIndex === false) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/error/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
