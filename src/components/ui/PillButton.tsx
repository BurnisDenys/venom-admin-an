import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "dark" | "primary" | "light" | "ghost-light" | "outline";
type Size = "sm" | "md" | "lg";

const baseClasses =
  "group inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0";

const variantClasses: Record<Variant, string> = {
  dark: "bg-ink text-white hover:bg-brand shadow-sm",
  primary: "bg-brand text-white hover:bg-brand-hover shadow-sm",
  light: "bg-white text-ink hover:bg-[#e4e7ec] shadow-sm",
  "ghost-light":
    "bg-white/10 text-white border border-white/25 hover:bg-white/20 backdrop-blur-sm",
  outline:
    "bg-white text-ink border border-border-subtle hover:bg-[#f2f4f7] hover:border-[#d0d5dd]",
};

const dotClasses: Record<Variant, string> = {
  dark: "bg-brand-light transition-colors duration-300 group-hover:bg-white",
  primary: "bg-white",
  light: "bg-brand",
  "ghost-light": "bg-white",
  outline: "bg-brand",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-4 py-2 text-[0.875rem]",
  md: "px-5 py-2.5 text-[0.9rem] sm:text-[0.9375rem]",
  lg: "px-5 py-3 text-[0.9rem] sm:px-6 sm:py-3.5 sm:text-[0.95rem]",
};

type PillLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: Variant;
  size?: Size;
  dot?: boolean;
  children: ReactNode;
};

export function PillLink({
  href,
  variant = "dark",
  size = "md",
  dot = true,
  className,
  children,
  ...rest
}: PillLinkProps) {
  return (
    <Link
      href={href}
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
      {...rest}
    >
      {dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])} aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </Link>
  );
}

type PillButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  dot?: boolean;
  children: ReactNode;
};

export function PillButton({
  variant = "primary",
  size = "md",
  dot = true,
  type = "button",
  className,
  children,
  ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
      {...rest}
    >
      {dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])} aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
