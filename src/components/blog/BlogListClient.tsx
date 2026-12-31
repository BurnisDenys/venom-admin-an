"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BLOG_ALL_CATEGORY,
  BLOG_CATEGORIES,
  formatBlogDateUk,
  type BlogCategory,
  type BlogPost,
} from "@/lib/blog-data";
import { cn, getInitials } from "@/lib/utils";

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      prefetch
      className="group flex h-full flex-col transition-transform duration-150 md:active:scale-[0.985]"
    >
      <div className="overflow-hidden rounded-[20px] bg-[#f4f5f7] ring-1 ring-border-subtle/70 transition-[box-shadow,ring-color] duration-200 group-hover:ring-ink/20 sm:rounded-[22px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={post.coverImageUrl}
          alt={post.coverImageAlt || post.title}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10.5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="mt-4 flex items-center gap-2.5 text-xs sm:gap-3">
        <span className="rounded-full bg-[#e6efff] px-3 py-1 font-medium text-brand">
          {post.category}
        </span>
        <span className="text-ink-muted">{post.readTime}</span>
      </div>

      <h3 className="mt-3 text-[1.15rem] font-normal leading-[1.28] tracking-[-0.02em] text-ink transition-colors duration-200 group-hover:text-brand sm:mt-3.5 sm:text-[1.28rem]">
        {post.title}
      </h3>

      <p className="mt-2 line-clamp-2 text-[0.875rem] leading-relaxed text-ink-muted sm:mt-2.5 sm:text-[0.9rem]">
        {post.excerpt}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5 sm:pt-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6efff] text-[10px] font-semibold text-brand">
            {getInitials(post.authorName)}
          </span>
          <span className="truncate text-xs font-semibold text-ink">{post.authorName}</span>
        </div>
        <span className="shrink-0 text-xs text-ink-muted">
          {formatBlogDateUk(post.publishedAt)}
        </span>
      </div>
    </Link>
  );
}

export function BlogListClient({ initialPosts }: { initialPosts: BlogPost[] }) {
  const [selected, setSelected] = useState<typeof BLOG_ALL_CATEGORY | BlogCategory>(
    BLOG_ALL_CATEGORY
  );

  // Instant 0ms filtering on the client from SSR-delivered posts
  const visible =
    selected === BLOG_ALL_CATEGORY
      ? initialPosts
      : initialPosts.filter((post) => post.category === selected);

  return (
    <div>
      {/* Horizontal scroll strip on mobile, wrapped row on tablet/desktop */}
      <div
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="Категорії блогу"
      >
        {BLOG_CATEGORIES.map((category) => {
          const active = selected === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(category)}
              className={cn(
                "shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-[0.8125rem] font-medium transition-colors sm:px-5 sm:py-2.5 sm:text-[0.875rem]",
                active ? "bg-ink text-white" : "bg-[#f4f5f7] text-ink hover:bg-[#e8edf5]"
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="mt-8 rounded-[24px] bg-[#f6f7f9] px-6 py-12 text-center sm:mt-10 sm:py-14">
          <p className="text-base font-medium text-ink">У цій категорії поки немає статей.</p>
          <p className="mt-1 text-sm text-ink-muted">
            Оберіть іншу категорію або перегляньте всі публікації.
          </p>
        </div>
      ) : (
        <div className="-mx-5 mt-8 flex gap-4 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-x-7 sm:gap-y-11 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-y-12">
          {visible.map((post) => (
            <div
              key={post.id || post.slug}
              className="w-[80vw] max-w-[320px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none"
            >
              <BlogCard post={post} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
