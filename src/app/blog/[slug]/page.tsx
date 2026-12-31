import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { BlogCard } from "@/components/blog/BlogListClient";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { formatBlogDateUk } from "@/lib/blog-data";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  resolveCanonicalBase,
} from "@/lib/seo";
import { getInitials } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getRepository().getBlogPostBySlug(slug);
  if (!post) return { title: "Статтю не знайдено" };
  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: [post.authorName],
      images: post.coverImageUrl ? [{ url: post.coverImageUrl, alt: post.coverImageAlt || post.title }] : undefined,
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const repo = getRepository();
  const post = await repo.getBlogPostBySlug(slug);
  if (!post) notFound();

  const [recommended, clinic] = await Promise.all([
    repo.getRecommendedBlogPosts(slug, 3),
    repo.getClinic(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);
  const baseUrl = resolveCanonicalBase(clinic.seoCanonicalBase);
  const articleJsonLd = buildBlogPostingJsonLd(post, clinic, baseUrl);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Головна", path: "/" },
      { name: "Блог", path: "/blog" },
      { name: post.title, path: `/blog/${post.slug}` },
    ],
    baseUrl
  );

  return (
    <PublicChrome locale="uk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <article className="py-12 md:py-20">
        <div className="container-clinic max-w-3xl">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Усі статті
          </Link>

          <div className="mt-8 text-center">
            <div className="animate-hero-up inline-flex items-center gap-3 text-xs">
              <span className="rounded-full bg-[#e6efff] px-3.5 py-1 font-medium text-brand">
                {post.category}
              </span>
              <span className="text-ink-muted">{post.readTime}</span>
            </div>

            <h1 className="animate-hero-up-delay-1 mt-5 text-3xl font-normal leading-[1.08] tracking-[-0.035em] text-ink sm:text-5xl">
              {post.title}
            </h1>

            <p className="animate-hero-up-delay-2 mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              {post.excerpt}
            </p>

            <div className="animate-hero-up-delay-3 mt-7 inline-flex items-center gap-3 text-left">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e6efff] text-xs font-semibold text-brand">
                {getInitials(post.authorName)}
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{post.authorName}</p>
                <p className="text-xs text-ink-muted">
                  {formatBlogDateUk(post.publishedAt, true)}
                </p>
              </div>
            </div>
          </div>

          <figure className="animate-hero-up-delay-3 mt-10">
            <div className="overflow-hidden rounded-[24px] bg-[#f4f5f7] ring-1 ring-border-subtle/70 sm:rounded-[30px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImageUrl}
                alt={post.coverImageAlt || post.title}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
            {post.coverImageAlt ? (
              <figcaption className="mt-2.5 text-center text-xs text-ink-muted">
                {post.coverImageAlt}
              </figcaption>
            ) : null}
          </figure>

          <div className="mt-12 space-y-9">
            {post.sections.map((section) => {
              const blocks = section.body
                .split(/\n\s*\n/)
                .map((block) => block.trim())
                .filter(Boolean);

              return (
                <section key={section.heading}>
                  <h2 className="text-2xl font-normal tracking-[-0.02em] text-ink sm:text-[1.75rem]">
                    {section.heading}
                  </h2>
                  <div className="mt-3.5 space-y-3.5">
                    {blocks.map((block, blockIdx) => {
                      const lines = block
                        .split("\n")
                        .map((l) => l.trim())
                        .filter(Boolean);
                      const isBulletList =
                        lines.length > 0 &&
                        lines.every((l) => l.startsWith("•") || l.startsWith("- "));

                      if (isBulletList) {
                        return (
                          <ul
                            key={blockIdx}
                            className="space-y-2 rounded-2xl border border-border-subtle/80 bg-[#f8f9fb] p-4 sm:p-5"
                          >
                            {lines.map((line, lineIdx) => (
                              <li
                                key={lineIdx}
                                className="flex items-start gap-2.5 text-[0.95rem] leading-relaxed text-ink-body sm:text-base"
                              >
                                <span
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                                  aria-hidden="true"
                                />
                                <span>{line.replace(/^[•-]\s*/, "")}</span>
                              </li>
                            ))}
                          </ul>
                        );
                      }

                      return (
                        <p
                          key={blockIdx}
                          className="text-base leading-relaxed text-ink-body"
                        >
                          {block}
                        </p>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {post.tags.length > 0 ? (
            <div className="mt-10 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#f4f5f7] px-3.5 py-1.5 text-xs font-medium text-ink-secondary"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-12 flex items-center gap-4 rounded-[28px] bg-[#f4f5f7] p-6 sm:p-7">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-brand shadow-xs">
              {getInitials(post.authorName)}
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-brand">
                Автор матеріалу
              </p>
              <p className="mt-0.5 text-lg font-semibold text-ink">{post.authorName}</p>
              <p className="text-sm text-ink-muted">{post.authorRole}</p>
            </div>
          </div>
        </div>
      </article>

      {recommended.length > 0 ? (
        <section className="border-t border-border-subtle/70 bg-white py-16 md:py-20">
          <ScrollReveal className="container-clinic">
            <p className="eyebrow-dot text-brand">Рекомендації</p>
            <h2 className="mt-2.5 text-3xl font-normal tracking-[-0.03em] text-ink sm:text-4xl">
              Схожі статті для вас.
            </h2>

            <div className="mt-9 grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {recommended.map((item, idx) => (
                <ScrollReveal key={item.id || item.slug} delay={idx * 75}>
                  <BlogCard post={item} />
                </ScrollReveal>
              ))}
            </div>
          </ScrollReveal>
        </section>
      ) : null}

      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Заплануйте діагностичний візит."
          description="Консультація спеціаліста одразу після обстеження у медичному центрі ВенОм у Дрогобичі."
          primaryLabel="Запис на консультацію"
          primaryHref="/contact"
          secondaryLabel="Зв'язатися з нами"
          secondaryHref="/contact"
          imageUrl={siteMedia.blogPostCta}
          imageAlt="Консультація лікаря медичного центру ВенОм"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
