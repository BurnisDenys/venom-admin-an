"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const GOOGLE_AVATAR_COLORS = [
  "#1a73e8", // Google Blue
  "#ea4335", // Google Red
  "#34a853", // Google Green
  "#e37400", // Google Orange
  "#9334e6", // Google Purple
  "#00897b", // Google Teal
  "#c5221f", // Deep Red
  "#3949ab", // Indigo
];

export function pickRandomGoogleAvatarColor(exclude?: string): string {
  const pool = exclude
    ? GOOGLE_AVATAR_COLORS.filter((c) => c.toLowerCase() !== exclude.toLowerCase())
    : GOOGLE_AVATAR_COLORS;
  return pool[Math.floor(Math.random() * pool.length)] ?? GOOGLE_AVATAR_COLORS[0];
}

export function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

type GoogleAvatarProps = {
  authorName: string;
  avatarUrl?: string;
  avatarBg?: string;
  size?: "sm" | "md" | "lg";
  showGoogleBadge?: boolean;
  className?: string;
};

const SIZE_CLASSES: Record<NonNullable<GoogleAvatarProps["size"]>, string> = {
  sm: "h-10 w-10 text-sm",
  md: "h-11 w-11 text-base",
  lg: "h-12 w-12 text-lg",
};

const BADGE_CLASSES: Record<NonNullable<GoogleAvatarProps["size"]>, string> = {
  sm: "h-4 w-4 p-[2px]",
  md: "h-4.5 w-4.5 p-[2.5px]",
  lg: "h-5 w-5 p-[2.5px]",
};

export function GoogleAvatar({
  authorName,
  avatarUrl,
  avatarBg,
  size = "md",
  showGoogleBadge = true,
  className,
}: GoogleAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const bgColor = avatarBg?.trim().startsWith("#") ? avatarBg.trim() : GOOGLE_AVATAR_COLORS[0];
  const trimmedName = authorName.trim();
  const initial = trimmedName ? trimmedName.charAt(0).toUpperCase() : "G";
  const showImage = Boolean(avatarUrl?.trim()) && !imgError;

  return (
    <span className={cn("relative inline-flex shrink-0", SIZE_CLASSES[size], className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={trimmedName || "Google user"}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full rounded-full object-cover ring-2 ring-white shadow-xs"
        />
      ) : (
        <span
          style={{ backgroundColor: bgColor }}
          className="inline-flex h-full w-full items-center justify-center rounded-full font-medium text-white ring-2 ring-white shadow-xs select-none"
          aria-hidden="true"
        >
          {initial}
        </span>
      )}

      {showGoogleBadge ? (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 inline-flex items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/10",
            BADGE_CLASSES[size]
          )}
          title="Акаунт Google"
        >
          <GoogleMark className="h-full w-full" />
        </span>
      ) : null}
    </span>
  );
}
