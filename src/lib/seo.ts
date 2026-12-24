import type { ClinicInfo } from "@/lib/types";

export const DEFAULT_CANONICAL_BASE = "https://venom-clinic.com.ua";
export const DEFAULT_SEO_TITLE =
  "Медичний центр «ВенОм» | УЗД судин, кардіологія та діагностика у Дрогобичі";
export const DEFAULT_SEO_DESCRIPTION =
  "Медичний центр ВенОм у Дрогобичі: УЗД судин, флебологія, ехокардіографія, ЕКГ, холтерівське моніторування та УЗД з консультацією одразу після обстеження.";
export const DEFAULT_SEO_KEYWORDS =
  "медичний центр VenOM, ВенОм Дрогобич, УЗД судин, флеболог Дрогобич, кардіолог Дрогобич, ехокардіографія, ЕКГ, холтер, УЗД діагностика";
export const DEFAULT_OG_IMAGE = "/images/hero-ultrasound.jpg";

/**
 * Resolves a valid URL base for metadataBase, canonical links, sitemap, and robots.
 */
export function resolveCanonicalBase(raw?: string): string {
  const candidate = raw?.trim();
  if (!candidate) return DEFAULT_CANONICAL_BASE;
  try {
    const parsed = new URL(candidate.startsWith("http") ? candidate : `https://${candidate}`);
    return parsed.origin;
  } catch {
    return DEFAULT_CANONICAL_BASE;
  }
}

export function buildClinicJsonLd(clinic: ClinicInfo, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    name: clinic.name,
    url: baseUrl,
    telephone: clinic.phone,
    email: clinic.email,
    image: new URL(clinic.seoOgImage?.trim() || DEFAULT_OG_IMAGE, baseUrl).toString(),
    description: clinic.seoDescription?.trim() || DEFAULT_SEO_DESCRIPTION,
    address: {
      "@type": "PostalAddress",
      streetAddress: clinic.address,
      addressLocality: clinic.city || "Дрогобич",
      addressRegion: clinic.region || "Львівська область",
      postalCode: clinic.postalCode || "82100",
      addressCountry: "UA",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: clinic.rating,
      reviewCount: clinic.reviewCount,
    },
  };
}
