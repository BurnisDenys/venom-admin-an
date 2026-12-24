import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  inverted?: boolean;
  showSubtext?: boolean;
  subtext?: string;
  showWordmark?: boolean;
  size?: "sm" | "md";
};

export function BrandLogo({
  className,
  inverted = false,
  showSubtext = false,
  subtext = "Medical Center",
  showWordmark = true,
  size = "md",
}: BrandLogoProps) {
  const iconBoxSize = size === "sm" ? "h-8 w-8" : "h-9 w-9";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-[10px] transition-transform duration-200 group-hover:scale-105",
          iconBoxSize,
          inverted ? "bg-white p-1 shadow-xs" : ""
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/venom-mark.png"
          alt={showWordmark ? "" : "ВенОм"}
          width={size === "sm" ? 32 : 36}
          height={size === "sm" ? 32 : 36}
          className="h-full w-full object-contain"
        />
      </span>
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "text-[1.0625rem] font-bold tracking-[-0.03em]",
              inverted ? "text-white" : "text-ink"
            )}
          >
            ВенОм
          </span>
          {showSubtext ? (
            <span
              className={cn(
                "mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
                inverted ? "text-white/70" : "text-ink-muted"
              )}
            >
              {subtext}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
