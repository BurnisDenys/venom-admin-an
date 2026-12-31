import type { Metadata } from "next";
import Link from "next/link";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { BlogListClient } from "@/components/blog/BlogListClient";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { formatBlogDateUk } from "@/lib/blog-data";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { getInitials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Блог",
  description:
    "Експертні поради лікарів медичного центру «ВенОм» у Дрогобичі: УЗД судин, кардіологія, підготовка до обстежень та профілактика.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Блог | Медичний центр «ВенОм» Дрогобич",
    description:
      "Корисні статті та рекомендації лікарів медичного центру «ВенОм» у Дрогобичі.",
    url: "/blog",
  },
};

export default async function BlogPage() {
  const repo = getRepository();
  const [posts, clinic] = await Promise.all([
    repo.listBlogPosts({ publishedOnly: true }),
    repo.getClinic(),
  ]);
  const featured = posts.find((p) => p.featured) ?? posts[0] ?? null;
  const siteMedia = resolveSiteMedia(clinic.siteMedia);

  return (
    <PublicChrome locale="uk">
      {/* Slide 1: Full-bleed Photo Hero matching screenshot */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.blogHero}
            alt="Рецепція медичного центру ВенОм"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,22,48,0.18)_0%,rgba(12,22,48,0.42)_52%,rgba(7,18,46,0.86)_100%)]" />
        </div>

        <div className="container-clinic relative flex min-h-[380px] flex-col justify-end pb-9 pt-20 sm:min-h-[490px] sm:pb-16 sm:pt-24 lg:min-h-[560px] lg:pb-20">
          <div className="flex flex-col gap-4 sm:gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl">
              <span className="animate-hero-up inline-flex items-center rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm">
                Блог
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                Поради для здоров&apos;я
                <br />
                серця та судин.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              Експертні поради, практичні рекомендації перед УЗД та новини нашого центру у
              Дрогобичі.
            </p>
          </div>
        </div>
      </section>

      {/* Slide 2: Featured Article Card matching screenshot */}
      {featured ? (
        <section className="bg-white py-14 md:py-20">
          <ScrollReveal className="container-clinic">
            <Link
              href={`/blog/${featured.slug}`}
              className="group grid items-center gap-7 rounded-[28px] bg-[#f4f5f7] p-4 transition-colors duration-200 hover:bg-[#eff1f5] sm:rounded-[32px] sm:p-6 lg:grid-cols-12 lg:gap-12 lg:p-7"
            >
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-[20px] bg-white sm:rounded-[24px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featured.coverImageUrl}
                    alt={featured.coverImageAlt || featured.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] lg:aspect-[1.15/1]"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-center px-2 py-2 lg:col-span-6 lg:px-0 lg:pr-8">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="rounded-full bg-[#e6efff] px-3.5 py-1 font-medium text-brand">
                    Рекомендовано
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1 font-medium text-ink">
                    {featured.category}
                  </span>
                  <span className="pl-1 text-ink-muted">{featured.readTime}</span>
                </div>

                <h2 className="mt-4 text-2xl font-normal leading-[1.15] tracking-[-0.03em] text-ink transition-colors duration-200 group-hover:text-brand sm:mt-5 sm:text-3xl lg:text-[2.3rem]">
                  {featured.title}
                </h2>

                <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-ink-muted sm:text-base">
                  {featured.excerpt}
                </p>

                <div className="mt-8 flex items-center gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand shadow-xs">
                    {getInitials(featured.authorName)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{featured.authorName}</p>
                    <p className="text-xs text-ink-muted">
                      {formatBlogDateUk(featured.publishedAt, true)}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          </ScrollReveal>
        </section>
      ) : null}

      {/* Slide 3 & 4: Latest Articles + Filter Pills + 3-col grid matching screenshot */}
      <section className="bg-white pb-16 pt-6 md:pb-24 md:pt-10">
        <ScrollReveal className="container-clinic">
          <p className="eyebrow-dot text-brand">Останні статті</p>
          <h2 className="mt-3 text-3xl font-normal leading-[1.08] tracking-[-0.035em] text-ink sm:text-[2.95rem]">
            Свіжі поради від наших лікарів.
          </h2>

          <div className="mt-8">
            <BlogListClient initialPosts={posts} />
          </div>
        </ScrollReveal>
      </section>

      {/* Slide 5: Blue Split CTA Banner matching screenshot */}
      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Маєте запитання до наших лікарів?"
          description="Запишіться на консультацію та отримайте персональні рекомендації."
          primaryLabel="Запис на консультацію"
          primaryHref="/contact"
          secondaryLabel="Зв'язатися з нами"
          secondaryHref="/contact"
          imageUrl={siteMedia.blogCta}
          imageAlt="Лікар медичного центру ВенОм консультує пацієнтку"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
