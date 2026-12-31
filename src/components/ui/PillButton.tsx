import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "dark" | "primary" | "light" | "ghost-light" | "outline" | "text";
type Size = "sm" | "md" | "lg";

const baseClasses =
  "group inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed";

const arrowBaseClasses =
  "group inline-flex h-12 items-center justify-center gap-3.5 rounded-full pl-6 pr-2 text-[0.9375rem] font-medium transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed";

const variantClasses: Record<Variant, string> = {
  dark: "bg-ink text-white hover:bg-brand shadow-sm",
  primary: "bg-brand text-white hover:bg-brand-hover shadow-sm",
  light: "bg-white text-ink hover:bg-[#f2f4f7] shadow-sm",
  "ghost-light":
    "bg-white/10 text-white border border-white/25 hover:bg-white/20 backdrop-blur-sm",
  outline:
    "bg-white text-ink border border-border-subtle hover:bg-[#f2f4f7] shadow-sm",
  text: "bg-transparent text-ink-secondary hover:text-brand hover:bg-surface-muted/70",
};

const dotClasses: Record<Variant, string> = {
  dark: "bg-brand-light transition-colors duration-300 group-hover:bg-white",
  primary: "bg-white",
  light: "bg-brand",
  "ghost-light": "bg-white",
  outline: "bg-brand",
  text: "bg-brand",
};

const arrowCircleClasses: Record<Variant, string> = {
  dark: "bg-white text-ink group-hover:text-brand",
  primary: "bg-white text-brand",
  light: "bg-ink text-white group-hover:bg-brand",
  "ghost-light": "bg-white text-ink",
  outline: "bg-ink text-white group-hover:bg-brand",
  text: "bg-ink text-white group-hover:bg-brand",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-4 py-2 text-[0.875rem]",
  md: "px-5 py-2.5 text-[0.9rem] sm:text-[0.9375rem]",
  lg: "px-5 py-3 text-[0.9rem] sm:px-6 sm:py-3.5 sm:text-[0.95rem]",
};

function ArrowBadge({ variant }: { variant: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
        arrowCircleClasses[variant]
      )}
      aria-hidden="true"
    >
      <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
        <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[150%]" />
        <ArrowRight className="absolute h-4 w-4 -translate-x-[150%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
      </span>
    </span>
  );
}

type PillLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: Variant;
  size?: Size;
  dot?: boolean;
  arrow?: boolean;
  children: ReactNode;
};

export function PillLink({
  href,
  variant = "dark",
  size = "md",
  dot = true,
  arrow = false,
  className,
  children,
  ...rest
}: PillLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        arrow ? arrowBaseClasses : baseClasses,
        variantClasses[variant],
        !arrow && sizeClasses[size],
        className
      )}
      {...rest}
    >
      {!arrow && dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])} aria-hidden="true" />
      ) : null}
      <span className="inline-flex items-center gap-2">{children}</span>
      {arrow ? <ArrowBadge variant={variant} /> : null}
    </Link>
  );
}

type PillButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  dot?: boolean;
  arrow?: boolean;
  children: ReactNode;
};

export function PillButton({
  variant = "primary",
  size = "md",
  dot = true,
  arrow = false,
  type = "button",
  className,
  children,
  ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        arrow ? arrowBaseClasses : baseClasses,
        variantClasses[variant],
        !arrow && sizeClasses[size],
        className
      )}
      {...rest}
    >
      {!arrow && dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])} aria-hidden="true" />
      ) : null}
      <span className="inline-flex items-center gap-2">{children}</span>
      {arrow ? <ArrowBadge variant={variant} /> : null}
    </button>
  );
}
