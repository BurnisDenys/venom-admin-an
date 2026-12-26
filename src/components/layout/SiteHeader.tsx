"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  const [scrolled, setScrolled] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    setMobileOpen(false);
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const next = window.scrollY > 28;
        setScrolled((prev) => (prev === next ? prev : next));
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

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
    if (pendingHref !== null) return item.href === pendingHref;
    if (item.href === "/") return pathname === "/";
    if (item.match) {
      return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const activeHref = navItems.find((item) => isActive(item))?.href ?? null;
  const isFloating = scrolled && !mobileOpen;

  const updateIndicator = useCallback(() => {
    const navEl = navRef.current;
    const activeEl = activeHref ? itemRefs.current[activeHref] : null;
    if (!navEl || !activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const x = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicator((prev) =>
      prev.x === x && prev.width === width && prev.ready ? prev : { x, width, ready: true }
    );
  }, [activeHref]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, isFloating, pathname, pendingHref]);

  useEffect(() => {
    const handleResize = () => updateIndicator();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [updateIndicator]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 h-16 lg:h-[76px] transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isFloating ? "px-3 pt-2.5 sm:px-6 sm:pt-3" : "px-0 pt-0"
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full items-center justify-between gap-3 transition-[max-width,height,padding,border-radius,background-color,border-color,box-shadow,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:gap-4",
          isFloating
            ? "h-[54px] max-w-[1120px] rounded-full border border-white/75 bg-white/70 px-4 shadow-[0_14px_38px_-14px_rgba(5,22,63,0.22)] ring-1 ring-ink/[0.06] backdrop-blur-xl backdrop-saturate-150 sm:px-6 lg:h-[60px] lg:px-7"
            : "h-16 max-w-full rounded-none border-b border-border-subtle/80 bg-white/95 px-4 shadow-none backdrop-blur-md sm:px-6 lg:h-[76px] lg:px-8"
        )}
      >
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 lg:gap-4">
        <Link
          href="/"
          prefetch
          className="group inline-flex items-center"
          aria-label={isUk ? "Медичний центр ВенОм — Головна" : "ВенОм — Головна"}
        >
          <BrandLogo />
        </Link>

        <nav
          ref={navRef}
          className="relative hidden items-center gap-0.5 lg:flex xl:gap-1"
          aria-label={isUk ? "Головна навігація" : "Primary navigation"}
        >
          <span
            aria-hidden="true"
            style={{
              transform: `translate3d(${indicator.x}px, 0, 0)`,
              width: `${indicator.width}px`,
              opacity: indicator.ready ? 1 : 0,
            }}
            className={cn(
              "pointer-events-none absolute inset-y-0 left-0 rounded-full will-change-transform transition-[transform,width,opacity,background-color] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
              isFloating
                ? "bg-brand-soft shadow-[inset_0_0_0_1px_rgba(11,99,246,0.12)]"
                : "bg-brand-soft/85"
            )}
          />
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                ref={(el) => {
                  itemRefs.current[item.href] = el;
                }}
                href={item.href}
                prefetch
                onClick={() => {
                  if (item.href !== pathname) setPendingHref(item.href);
                }}
                className={cn(
                  "relative z-10 rounded-full px-3 xl:px-4 py-2 text-[0.9rem] xl:text-[0.9375rem] font-medium whitespace-nowrap transition-colors duration-200 active:scale-[0.97]",
                  active ? "text-brand" : "text-ink hover:text-brand"
                )}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-6">
          <SiteSearch locale={locale} />
          <a
            href={phoneHref}
            className="text-[0.95rem] font-semibold tracking-[-0.01em] text-ink tabular-nums transition-colors duration-200 hover:text-brand whitespace-nowrap"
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
