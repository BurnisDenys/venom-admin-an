import type { BlogPost, ClinicInfo, Doctor, FaqItem } from "@/lib/types";
import type { LocalizedService } from "@/lib/home-uk";

export const DEFAULT_CANONICAL_BASE = "https://venom-clinic.com.ua";
export const DEFAULT_SEO_TITLE =
  "Медичний центр «ВенОм» Дрогобич | УЗД судин, флеболог, кардіолог";
export const DEFAULT_SEO_DESCRIPTION =
  "Медичний центр «ВенОм» у Дрогобичі: точне УЗД судин і органів, флебологія, лікування варикозу, ЕхоКГ, ЕКГ, Холтер та консультації профільних лікарів без черг.";
export const DEFAULT_SEO_KEYWORDS =
  "медичний центр ВенОм, ВенОм Дрогобич, УЗД Дрогобич, УЗД судин Дрогобич, флеболог Дрогобич, лікування варикозу Дрогобич, кардіолог Дрогобич, ехокардіографія Дрогобич, ЕКГ Дрогобич, Холтер Дрогобич, травматолог Дрогобич, гінеколог Дрогобич, діагностика Дрогобич";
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

function buildOpeningHoursSpecification(clinic: ClinicInfo) {
  const specs: Array<{
    "@type": "OpeningHoursSpecification";
    dayOfWeek: string[];
    opens: string;
    closes: string;
  }> = [];

  for (const item of clinic.workingHours ?? []) {
    const timeMatch = item.hours.match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
    if (!timeMatch) continue;
    const [, opens, closes] = timeMatch;
    const lowerDays = item.days.toLowerCase();

    if (lowerDays.includes("пн") && lowerDays.includes("пт")) {
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens,
        closes,
      });
    } else if (lowerDays.includes("сб")) {
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday"],
        opens,
        closes,
      });
    }
  }

  return specs;
}

export function buildClinicJsonLd(clinic: ClinicInfo, baseUrl: string) {
  const sameAs = [
    clinic.messengers?.instagram,
    clinic.messengers?.facebook,
    clinic.messengers?.telegram,
    clinic.messengers?.googleMapsUrl,
  ].filter((url): url is string => Boolean(url && url.startsWith("http")));

  const openingHoursSpecification = buildOpeningHoursSpecification(clinic);

  return {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": `${baseUrl}/#clinic`,
    name: clinic.name,
    alternateName: ["Медичний центр ВенОм", "VenOM Medical Center", "ВенОм Дрогобич"],
    url: baseUrl,
    telephone: clinic.phone,
    email: clinic.email,
    priceRange: "₴₴",
    image: new URL(clinic.seoOgImage?.trim() || DEFAULT_OG_IMAGE, baseUrl).toString(),
    logo: new URL("/images/venom-logo.png", baseUrl).toString(),
    description: clinic.seoDescription?.trim() || DEFAULT_SEO_DESCRIPTION,
    medicalSpecialty: [
      "DiagnosticRadiology",
      "Cardiovascular",
      "Cardiology",
      "Orthopedic",
      "Gynecologic",
    ],
    areaServed: [
      { "@type": "City", name: "Дрогобич" },
      { "@type": "City", name: "Трускавець" },
      { "@type": "City", name: "Борислав" },
      { "@type": "City", name: "Стебник" },
      { "@type": "City", name: "Стрий" },
      { "@type": "AdministrativeArea", name: "Львівська область" },
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress: clinic.address,
      addressLocality: clinic.city || "Дрогобич",
      addressRegion: clinic.region || "Львівська область",
      postalCode: clinic.postalCode || "82100",
      addressCountry: "UA",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 49.3526,
      longitude: 23.5054,
    },
    ...(clinic.messengers?.googleMapsUrl ? { hasMap: clinic.messengers.googleMapsUrl } : {}),
    ...(openingHoursSpecification.length > 0 ? { openingHoursSpecification } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: clinic.rating,
      reviewCount: clinic.reviewCount,
      bestRating: 5,
      worstRating: 1,
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  baseUrl: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: new URL(item.path, baseUrl).toString(),
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildServiceJsonLd(
  service: LocalizedService,
  clinic: ClinicInfo,
  baseUrl: string,
  categoryTitle?: string
) {
  const numericPrice = service.priceLabel.replace(/[^\d]/g, "");
  return {
    "@context": "https://schema.org",
    "@type": "MedicalProcedure",
    name: service.title,
    description: service.note,
    url: `${baseUrl}/services/${service.slug}`,
    ...(categoryTitle ? { procedureType: categoryTitle } : {}),
    provider: {
      "@type": "MedicalClinic",
      "@id": `${baseUrl}/#clinic`,
      name: clinic.name,
      telephone: clinic.phone,
      address: {
        "@type": "PostalAddress",
        streetAddress: clinic.address,
        addressLocality: clinic.city || "Дрогобич",
        addressCountry: "UA",
      },
    },
    ...(numericPrice
      ? {
          offers: {
            "@type": "Offer",
            price: numericPrice,
            priceCurrency: "UAH",
            availability: "https://schema.org/InStock",
            url: `${baseUrl}/services/${service.slug}`,
          },
        }
      : {}),
  };
}

export function buildPhysicianJsonLd(doctor: Doctor, clinic: ClinicInfo, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Physician",
    name: doctor.fullName,
    description: doctor.focus || doctor.shortRole,
    jobTitle: doctor.shortRole,
    medicalSpecialty: doctor.specialtyBadge,
    url: `${baseUrl}/doctors/${doctor.slug}`,
    ...(doctor.portraitUrl
      ? { image: new URL(doctor.portraitUrl, baseUrl).toString() }
      : {}),
    ...(doctor.languages?.length ? { knowsLanguage: doctor.languages } : {}),
    worksFor: {
      "@type": "MedicalClinic",
      "@id": `${baseUrl}/#clinic`,
      name: clinic.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: clinic.address,
        addressLocality: clinic.city || "Дрогобич",
        addressCountry: "UA",
      },
    },
  };
}

export function buildBlogPostingJsonLd(post: BlogPost, clinic: ClinicInfo, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: new URL(post.coverImageUrl || DEFAULT_OG_IMAGE, baseUrl).toString(),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    mainEntityOfPage: `${baseUrl}/blog/${post.slug}`,
    articleSection: post.category,
    keywords: post.tags.join(", "),
    inLanguage: "uk-UA",
    author: {
      "@type": "Person",
      name: post.authorName,
      jobTitle: post.authorRole,
    },
    publisher: {
      "@type": "MedicalClinic",
      "@id": `${baseUrl}/#clinic`,
      name: clinic.name,
      logo: {
        "@type": "ImageObject",
        url: new URL("/images/venom-logo.png", baseUrl).toString(),
      },
    },
  };
}
