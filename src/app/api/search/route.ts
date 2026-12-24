import { NextResponse, type NextRequest } from "next/server";
import { getRepository } from "@/lib/db";
import { localizeDoctorUk, localizeServiceUk } from "@/lib/home-uk";

export async function GET(request: NextRequest) {
  try {
    const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
    const repo = getRepository();

    const [doctors, { services }, blogPosts] = await Promise.all([
      repo.listDoctors(),
      repo.getServices(),
      repo.listBlogPosts({ publishedOnly: true }),
    ]);

    const localizedDoctors = doctors.map(localizeDoctorUk);
    const localizedServices = services.map(localizeServiceUk);

    const matchedDoctors = (
      q
        ? localizedDoctors.filter((doc) =>
            [doc.fullName, doc.shortRole, doc.specialtyBadge, doc.focus, doc.bio]
              .join(" ")
              .toLowerCase()
              .includes(q)
          )
        : localizedDoctors
    ).slice(0, q ? 6 : 4);

    const matchedServices = (
      q
        ? localizedServices.filter((svc) =>
            [svc.title, svc.note, svc.category].join(" ").toLowerCase().includes(q)
          )
        : localizedServices.filter((svc) => svc.featured)
    ).slice(0, q ? 6 : 4);

    const matchedPosts = (
      q
        ? blogPosts.filter((post) =>
            [post.title, post.excerpt, post.category].join(" ").toLowerCase().includes(q)
          )
        : blogPosts
    ).slice(0, q ? 4 : 2);

    return NextResponse.json({
      doctors: matchedDoctors.map((d) => ({
        id: d.id,
        slug: d.slug,
        fullName: d.fullName,
        shortRole: d.shortRole,
        specialtyBadge: d.specialtyBadge,
        portraitUrl: d.portraitUrl,
      })),
      services: matchedServices.map((s) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        note: s.note,
        durationMin: s.durationMin,
      })),
      posts: matchedPosts.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        category: p.category,
        readTime: p.readTime,
      })),
    });
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
