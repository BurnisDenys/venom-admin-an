import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { getRepository } from "@/lib/db";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_KEYWORDS,
  DEFAULT_SEO_TITLE,
  resolveCanonicalBase,
} from "@/lib/seo";
import "./globals.css";

const manrope = Manrope({
  subsets: ["cyrillic", "latin"],
  display: "swap",
  variable: "--font-manrope",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["cyrillic-ext", "latin"],
  display: "swap",
  variable: "--font-jakarta",
  fallback: ["var(--font-manrope)", "ui-sans-serif", "system-ui", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const clinic = await getRepository().getClinic();
    const baseUrl = resolveCanonicalBase(clinic.seoCanonicalBase);
    const title = clinic.seoTitle?.trim() || DEFAULT_SEO_TITLE;
    const description = clinic.seoDescription?.trim() || DEFAULT_SEO_DESCRIPTION;
    const keywordsRaw = clinic.seoKeywords?.trim() || DEFAULT_SEO_KEYWORDS;
    const ogImage = clinic.seoOgImage?.trim() || DEFAULT_OG_IMAGE;
    const allowIndex = clinic.seoRobotsIndex !== false;

    return {
      metadataBase: new URL(baseUrl),
      title: {
        default: title,
        template: `%s | ${clinic.name}`,
      },
      description,
      keywords: keywordsRaw
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      category: "medical",
      alternates: {
        canonical: "/",
      },
      formatDetection: {
        telephone: true,
        email: true,
        address: true,
      },
      other: {
        "geo.region": "UA-46",
        "geo.placename": "Дрогобич",
        "geo.position": "49.3526;23.5054",
        ICBM: "49.3526, 23.5054",
      },
      robots: allowIndex
        ? { index: true, follow: true, googleBot: { index: true, follow: true } }
        : { index: false, follow: false },
      openGraph: {
        type: "website",
        locale: "uk_UA",
        siteName: clinic.name,
        title,
        description,
        images: [{ url: ogImage, width: 1200, height: 630, alt: clinic.name }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: {
        default: DEFAULT_SEO_TITLE,
        template: "%s | Медичний центр «ВенОм»",
      },
      description: DEFAULT_SEO_DESCRIPTION,
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uk"
      suppressHydrationWarning
      className={`${manrope.variable} ${plusJakartaSans.variable}`}
    >
      <body suppressHydrationWarning className="font-sans antialiased">{children}</body>
    </html>
  );
}
