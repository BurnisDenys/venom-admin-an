import { getRepository } from "@/lib/db";
import type { ClinicInfo } from "@/lib/types";

const DEFAULT_SYNC_DAYS = 7;
const RETRY_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours after a failed or unconfigured attempt
const FETCH_TIMEOUT_MS = 4500;

let inFlightSync: Promise<GoogleSyncResult> | null = null;
let lastAttemptAt = 0;

export type GooglePlaceReviewPayload = {
  name?: string;
  rating?: number;
  relativePublishTimeDescription?: string;
  publishTime?: string;
  text?: { text?: string; languageCode?: string };
  originalText?: { text?: string; languageCode?: string };
  authorAttribution?: {
    displayName?: string;
    uri?: string;
    photoUri?: string;
  };
};

export type GoogleSyncResult = {
  updated: boolean;
  rating: number;
  reviewCount: number;
  ratingUpdatedAt?: string;
  googlePlaceId?: string;
  syncedReviewsCount?: number;
  createdReviewsCount?: number;
  updatedReviewsCount?: number;
  source?: "places-api" | "maps-html" | "cache";
  reason?: string;
};

function getSyncIntervalMs(): number {
  const raw = Number(process.env.GOOGLE_REVIEWS_SYNC_DAYS);
  const days = Number.isFinite(raw) && raw >= 1 && raw <= 30 ? raw : DEFAULT_SYNC_DAYS;
  return days * 24 * 60 * 60 * 1000;
}

function isRatingStale(ratingUpdatedAt?: string): boolean {
  if (!ratingUpdatedAt) return true;
  const parsed = Date.parse(ratingUpdatedAt);
  if (!Number.isFinite(parsed)) return true;
  return Date.now() - parsed >= getSyncIntervalMs();
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchViaPlacesApi(
  clinic: ClinicInfo,
  apiKey: string
): Promise<{
  rating: number;
  reviewCount: number;
  placeId: string;
  reviews: GooglePlaceReviewPayload[];
} | null> {
  let placeId = process.env.GOOGLE_PLACE_ID?.trim() || clinic.googlePlaceId?.trim() || "";

  if (!placeId) {
    const query = [clinic.name, clinic.address, clinic.city, clinic.country]
      .filter(Boolean)
      .join(", ");
    const searchRes = await fetchWithTimeout("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "places.id,places.rating,places.userRatingCount,places.reviews",
      },
      body: JSON.stringify({ textQuery: query, languageCode: "uk" }),
    });

    if (!searchRes.ok) {
      throw new Error(`Places searchText failed with status ${searchRes.status}`);
    }

    const searchData = (await searchRes.json()) as {
      places?: Array<{
        id?: string;
        rating?: number;
        userRatingCount?: number;
        reviews?: GooglePlaceReviewPayload[];
      }>;
    };
    const first = searchData.places?.[0];
    if (!first) return null;

    if (
      typeof first.rating === "number" &&
      typeof first.userRatingCount === "number" &&
      first.id
    ) {
      return {
        rating: Math.round(first.rating * 10) / 10,
        reviewCount: Math.round(first.userRatingCount),
        placeId: first.id,
        reviews: Array.isArray(first.reviews) ? first.reviews : [],
      };
    }

    placeId = first.id ?? "";
  }

  if (!placeId) return null;

  const detailsRes = await fetchWithTimeout(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=uk`,
    {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "id,rating,userRatingCount,reviews",
      },
    }
  );

  if (!detailsRes.ok) {
    throw new Error(`Places details failed with status ${detailsRes.status}`);
  }

  const data = (await detailsRes.json()) as {
    id?: string;
    rating?: number;
    userRatingCount?: number;
    reviews?: GooglePlaceReviewPayload[];
  };

  if (typeof data.rating !== "number" || typeof data.userRatingCount !== "number") {
    return null;
  }

  return {
    rating: Math.round(data.rating * 10) / 10,
    reviewCount: Math.round(data.userRatingCount),
    placeId: data.id || placeId,
    reviews: Array.isArray(data.reviews) ? data.reviews : [],
  };
}

function normalizePhotoUri(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  return trimmed;
}

async function upsertGooglePlaceReviews(
  googleReviews: GooglePlaceReviewPayload[]
): Promise<{ syncedReviewsCount: number; createdReviewsCount: number; updatedReviewsCount: number }> {
  if (googleReviews.length === 0) {
    return { syncedReviewsCount: 0, createdReviewsCount: 0, updatedReviewsCount: 0 };
  }

  // Only import 4★ and 5★ reviews, prioritizing 5★ reviews first
  const eligibleReviews = [...googleReviews]
    .filter((item) => {
      const r = typeof item.rating === "number" ? Math.round(item.rating) : 0;
      return r >= 4;
    })
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  const repo = getRepository();
  const existing = await repo.listReviews();
  let createdReviewsCount = 0;
  let updatedReviewsCount = 0;

  for (const item of eligibleReviews) {
    const authorName = item.authorAttribution?.displayName?.trim();
    const quote = (item.text?.text || item.originalText?.text || "").trim();
    const rating = typeof item.rating === "number" ? Math.min(5, Math.max(4, Math.round(item.rating))) : 5;
    if (!authorName || quote.length < 5) continue;

    // Only store the real Google user profile/contributor URL, never a generic clinic search URL
    const googleMapsUrl = item.authorAttribution?.uri?.trim() || undefined;
    const avatarUrl = normalizePhotoUri(item.authorAttribution?.photoUri);
    const dateLabel = item.relativePublishTimeDescription?.trim() || "Відгук у Google";

    const match = existing.find((rev) => {
      if (item.authorAttribution?.uri && rev.googleMapsUrl === item.authorAttribution.uri.trim()) {
        return true;
      }
      return (
        rev.source === "google_seed" &&
        rev.authorName.trim().toLowerCase() === authorName.toLowerCase()
      );
    });

    if (match) {
      // Respect admin rejection if admin explicitly hid this review
      if (match.status === "rejected") continue;

      const needsUpdate =
        match.quote !== quote ||
        match.rating !== rating ||
        (avatarUrl && match.avatarUrl !== avatarUrl) ||
        (googleMapsUrl && match.googleMapsUrl !== googleMapsUrl) ||
        match.dateLabel !== dateLabel;

      if (needsUpdate) {
        await repo.updateReview(match.id, {
          rating,
          quote,
          dateLabel,
          ...(googleMapsUrl ? { googleMapsUrl } : {}),
          ...(avatarUrl ? { avatarUrl } : {}),
          source: "google_seed",
        });
        updatedReviewsCount += 1;
      }
    } else {
      const created = await repo.createReview({
        authorName,
        serviceLabel: "Пацієнт клініки · Google",
        rating,
        quote,
        status: "approved",
        source: "google_seed",
        dateLabel,
        googleMapsUrl,
        avatarUrl,
      });
      existing.unshift(created);
      createdReviewsCount += 1;
    }
  }

  return {
    syncedReviewsCount: eligibleReviews.length,
    createdReviewsCount,
    updatedReviewsCount,
  };
}

async function fetchViaPublicMapsHtml(
  mapsUrl: string
): Promise<{ rating: number; reviewCount: number } | null> {
  if (!mapsUrl || (!mapsUrl.includes("google.com/maps") && !mapsUrl.includes("maps.app.goo.gl"))) {
    return null;
  }

  const res = await fetchWithTimeout(mapsUrl, {
    method: "GET",
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept-Language": "uk-UA,uk;q=0.9,en-US;q=0.8",
    },
  });

  if (!res.ok) return null;
  const html = await res.text();

  // Try structured rating patterns occasionally embedded in Google Maps SSR/meta payloads
  const jsonLdMatch = html.match(
    /"ratingValue"\s*:\s*"?([1-5](?:\.\d)?)"?[^}]*"reviewCount"\s*:\s*"?(\d+)"?/i
  );
  if (jsonLdMatch) {
    const rating = Number(jsonLdMatch[1]);
    const reviewCount = Number(jsonLdMatch[2]);
    if (rating >= 1 && rating <= 5 && reviewCount > 0) {
      return { rating: Math.round(rating * 10) / 10, reviewCount };
    }
  }

  const metaMatch = html.match(/([1-5][.,]\d)\s*[★⭐]?\s*(?:·|\()\s*(\d[\d\s]*)\s*(?:відгук|review)/i);
  if (metaMatch) {
    const rating = Number(metaMatch[1].replace(",", "."));
    const reviewCount = Number(metaMatch[2].replace(/\s+/g, ""));
    if (rating >= 1 && rating <= 5 && reviewCount > 0) {
      return { rating: Math.round(rating * 10) / 10, reviewCount };
    }
  }

  // Fallback: match escaped Google Maps APP_INITIALIZATION_STATE tuple like [4.8, 283]
  const stateMatch = html.match(/\[([1-5]\.\d),(\d{2,5})(?:,|\])/);
  if (stateMatch) {
    const rating = Number(stateMatch[1]);
    const reviewCount = Number(stateMatch[2]);
    if (rating >= 1 && rating <= 5 && reviewCount >= 5) {
      return { rating: Math.round(rating * 10) / 10, reviewCount };
    }
  }

  return null;
}

async function performSync(force: boolean): Promise<GoogleSyncResult> {
  const repo = getRepository();
  const clinic = await repo.getClinic();

  if (!force) {
    if (!isRatingStale(clinic.ratingUpdatedAt)) {
      return {
        updated: false,
        rating: clinic.rating,
        reviewCount: clinic.reviewCount,
        ratingUpdatedAt: clinic.ratingUpdatedAt,
        googlePlaceId: clinic.googlePlaceId,
        source: "cache",
      };
    }

    if (Date.now() - lastAttemptAt < RETRY_COOLDOWN_MS) {
      return {
        updated: false,
        rating: clinic.rating,
        reviewCount: clinic.reviewCount,
        ratingUpdatedAt: clinic.ratingUpdatedAt,
        googlePlaceId: clinic.googlePlaceId,
        source: "cache",
        reason: "cooldown",
      };
    }
  }

  lastAttemptAt = Date.now();

  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
    if (apiKey) {
      const result = await fetchViaPlacesApi(clinic, apiKey);
      if (result) {
        const now = new Date().toISOString();
        const [updated, reviewStats] = await Promise.all([
          repo.updateClinic({
            rating: result.rating,
            reviewCount: result.reviewCount,
            ratingUpdatedAt: now,
            googlePlaceId: result.placeId,
          }),
          upsertGooglePlaceReviews(result.reviews),
        ]);
        return {
          updated: true,
          rating: updated.rating,
          reviewCount: updated.reviewCount,
          ratingUpdatedAt: updated.ratingUpdatedAt,
          googlePlaceId: updated.googlePlaceId,
          ...reviewStats,
          source: "places-api",
        };
      }
    }

    const mapsUrl = clinic.messengers?.googleMapsUrl?.trim() || "";
    if (mapsUrl) {
      const htmlResult = await fetchViaPublicMapsHtml(mapsUrl);
      if (htmlResult) {
        const now = new Date().toISOString();
        const updated = await repo.updateClinic({
          rating: htmlResult.rating,
          reviewCount: htmlResult.reviewCount,
          ratingUpdatedAt: now,
        });
        return {
          updated: true,
          rating: updated.rating,
          reviewCount: updated.reviewCount,
          ratingUpdatedAt: updated.ratingUpdatedAt,
          googlePlaceId: updated.googlePlaceId,
          source: "maps-html",
        };
      }
    }

    return {
      updated: false,
      rating: clinic.rating,
      reviewCount: clinic.reviewCount,
      ratingUpdatedAt: clinic.ratingUpdatedAt,
      googlePlaceId: clinic.googlePlaceId,
      reason: apiKey
        ? "Google Places API returned no rating data"
        : "GOOGLE_PLACES_API_KEY is not configured",
    };
  } catch (err) {
    console.warn("[google-maps-sync] Failed to sync Google Maps rating:", err);
    return {
      updated: false,
      rating: clinic.rating,
      reviewCount: clinic.reviewCount,
      ratingUpdatedAt: clinic.ratingUpdatedAt,
      googlePlaceId: clinic.googlePlaceId,
      reason: err instanceof Error ? err.message : "Sync failed",
    };
  }
}

export async function syncGoogleMapsRatingIfStale(): Promise<GoogleSyncResult> {
  if (inFlightSync) return inFlightSync;
  inFlightSync = performSync(false).finally(() => {
    inFlightSync = null;
  });
  return inFlightSync;
}

export async function syncGoogleMapsRatingNow(): Promise<GoogleSyncResult> {
  if (inFlightSync) return inFlightSync;
  inFlightSync = performSync(true).finally(() => {
    inFlightSync = null;
  });
  return inFlightSync;
}
