import type { MetadataRoute } from "next";
import { getRepository } from "@/lib/db";
import { CLINIC_DIRECTIONS } from "@/lib/directions";
import { resolveCanonicalBase } from "@/lib/seo";

export const dynamic = "force-dynamic";

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/services", changeFrequency: "weekly", priority: 0.9 },
  { path: "/doctors", changeFrequency: "weekly", priority: 0.9 },
  { path: "/our-team", changeFrequency: "monthly", priority: 0.7 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/book-appointment", changeFrequency: "monthly", priority: 0.8 },
  { path: "/legal", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const repo = getRepository();
  const [clinic, { services }, doctors, posts] = await Promise.all([
    repo.getClinic(),
    repo.getServices(),
    repo.listDoctors(),
    repo.listBlogPosts({ publishedOnly: true }),
  ]);

  const base = resolveCanonicalBase(clinic.seoCanonicalBase);
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${base}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  for (const dir of CLINIC_DIRECTIONS) {
    entries.push({
      url: `${base}/directions/${dir.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    });
  }

  for (const svc of services) {
    if (svc.active === false) continue;
    entries.push({
      url: `${base}/services/${svc.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const doc of doctors) {
    if (doc.active === false) continue;
    entries.push({
      url: `${base}/doctors/${doc.slug}`,
      lastModified: doc.updatedAt ? new Date(doc.updatedAt) : now,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const post of posts) {
    entries.push({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.updatedAt ? new Date(post.updatedAt) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return entries;
}
