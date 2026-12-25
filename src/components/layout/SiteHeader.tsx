"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteSearch } from "@/components/layout/SiteSearch";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CLINIC_UK } from "@/lib/home-uk";
import { cn } from "@/lib/utils";

const NAV_ITEMS_EN = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/doctors", label: "Our Team", match: ["/doctors", "/our-team"] },
  { href: "/services", label: "Services" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

const NAV_ITEMS_UK = [
  { href: "/", label: "Головна" },
  { href: "/about", label: "Про нас" },
  { href: "/doctors", label: "Команда", match: ["/doctors", "/our-team"] },
  { href: "/services", label: "Послуги" },
  { href: "/blog", label: "Блог" },
  { href: "/contact", label: "Контакти" },
];

export function SiteHeader({
  locale = "uk",
  phone = CLINIC_UK.phone,
  phoneHref = CLINIC_UK.phoneHref,
}: {
  locale?: "en" | "uk";
  phone?: string;
  phoneHref?: string;
}) {
  const isUk = locale === "uk";
  const navItems = isUk ? NAV_ITEMS_UK : NAV_ITEMS_EN;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const isActive = (item: (typeof navItems)[number]) => {
    if (item.href === "/") return pathname === "/";
    if (item.match) {
      return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-[76px] lg:gap-4 lg:px-8">
        <Link
          href="/"
          prefetch
          className="group inline-flex items-center"
          aria-label={isUk ? "Медичний центр ВенОм — Головна" : "ВенОм — Головна"}
        >
          <BrandLogo />
        </Link>

        <nav
          className="hidden lg:flex items-center gap-0.5 xl:gap-1"
          aria-label={isUk ? "Головна навігація" : "Primary navigation"}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className={cn(
                "rounded-full px-2.5 xl:px-3.5 py-2 text-[0.9rem] xl:text-[0.9375rem] font-medium whitespace-nowrap transition-colors",
                isActive(item) ? "text-brand" : "text-ink hover:text-brand"
              )}
              aria-current={isActive(item) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-6">
          <SiteSearch locale={locale} />
          <a
            href={phoneHref}
            className="text-[0.95rem] font-semibold tracking-[-0.01em] text-ink tabular-nums transition-colors duration-200 [@media(hover:hover)]:hover:text-brand whitespace-nowrap"
          >
            {phone}
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <SiteSearch locale={locale} compact />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-all duration-200 hover:bg-surface-muted active:scale-95"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              mobileOpen
                ? isUk
                  ? "Закрити меню навігації"
                  : "Close navigation menu"
                : isUk
                  ? "Відкрити меню навігації"
                  : "Open navigation menu"
            }
          >
            <span className="relative h-5 w-5">
              <Menu
                className={cn(
                  "absolute inset-0 h-5 w-5 transition-all duration-300 ease-out",
                  mobileOpen ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"
                )}
              />
              <X
                className={cn(
                  "absolute inset-0 h-5 w-5 transition-all duration-300 ease-out",
                  mobileOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0"
                )}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileOpen ? (
        <button
          type="button"
          aria-label={isUk ? "Закрити меню" : "Close menu"}
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 top-16 z-30 bg-brand-navy/25 backdrop-blur-[2px] lg:hidden animate-[fadeIn_200ms_ease-out]"
        />
      ) : null}

      {/* Smooth animated mobile drawer */}
      <div
        id="mobile-nav-drawer"
        aria-hidden={!mobileOpen}
        className={cn(
          "lg:hidden relative z-40 grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          mobileOpen ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div
            className={cn(
              "max-h-[calc(100svh-64px)] overflow-y-auto border-t border-border-subtle bg-white px-5 pb-6 pt-3 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              mobileOpen ? "translate-y-0" : "-translate-y-2"
            )}
          >
            <nav
              className="flex flex-col gap-1"
              aria-label={isUk ? "Мобільна навігація" : "Mobile navigation"}
            >
              {navItems.map((item, idx) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch
                    tabIndex={mobileOpen ? 0 : -1}
                    style={{
                      transitionDelay: mobileOpen ? `${Math.min(idx * 25, 125)}ms` : "0ms",
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-[0.95rem] font-medium transition-all duration-300",
                      mobileOpen ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0",
                      active
                        ? "bg-brand-soft text-brand font-semibold"
                        : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      {active ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                      ) : null}
                      {item.label}
                    </span>
                    <ChevronRight
                      className={cn(
                        "h-4 w-4 transition-transform",
                        active ? "text-brand" : "text-ink-placeholder"
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </nav>

            <p className="mt-3 border-t border-border-subtle pt-3 text-center font-mono text-[11px] text-ink-muted">
              Пн–Пт 09:00–17:30 · Сб 09:00–14:00
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
