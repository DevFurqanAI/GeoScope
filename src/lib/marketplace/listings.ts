import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/config/categories";
import { aggregateThemes, coarseCoordinate, demandTally, evidenceStatus, type ReviewScores } from "@/lib/marketplace/aggregate";
import { straightLineMeters } from "@/lib/analytics/spatial";
import { fetchInfrastructure } from "@/lib/providers/infrastructure/overpass";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CustomerEvidence } from "@/types/analysis";

type RegisteredRow = {
  id: string;
  name: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  address: string;
  phone: string;
  public_email: string;
  hours: string;
  offerings: string;
  photo_urls: string[];
  verified: boolean;
};

export type MarketListing = {
  id: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  kind: "mapped" | "registered";
  verified: boolean;
  address: string | null;
  phone: string | null;
  rating: number | null;
  reviewCount: number;
};

function average(values: number[]): number | null {
  if (!values.length) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

export async function loadRegistered(category: BusinessCategory | null): Promise<RegisteredRow[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  let query = supabase.from("businesses").select("id,name,category,description,latitude,longitude,address,phone,public_email,hours,offerings,photo_urls,verified").limit(400);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error || !data) return [];
  return data as RegisteredRow[];
}

export async function discoverListings(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  category: BusinessCategory | null;
  minRating: number | null;
}): Promise<{ listings: MarketListing[]; infrastructure: "success" | "partial" | "error"; registeredAvailable: boolean }> {
  const supabase = await createServerSupabase();
  const infrastructure = await fetchInfrastructure(input.latitude, input.longitude, input.radiusMeters);
  const allowed = input.category ? new Set<string>(BUSINESS_CATEGORIES[input.category].competitors) : null;
  const mapped: MarketListing[] = (infrastructure.data ?? [])
    .filter((feature) => !allowed || allowed.has(feature.category))
    .map((feature) => ({
      id: `osm:${feature.sourceId}`,
      name: feature.name ?? "Unnamed mapped place",
      category: feature.category,
      latitude: feature.latitude,
      longitude: feature.longitude,
      distanceMeters: straightLineMeters(
        { latitude: input.latitude, longitude: input.longitude },
        { latitude: feature.latitude, longitude: feature.longitude },
      ),
      kind: "mapped" as const,
      verified: false,
      address: null,
      phone: null,
      rating: null,
      reviewCount: 0,
    }))
    .filter((item) => item.distanceMeters <= input.radiusMeters);

  const rows = await loadRegistered(input.category);
  const ids = rows.map((row) => row.id);
  const ratings = new Map<string, number[]>();
  if (supabase && ids.length) {
    const { data } = await supabase.from("business_reviews_public").select("business_id,overall").in("business_id", ids);
    for (const row of data ?? []) {
      const list = ratings.get(row.business_id) ?? [];
      list.push(row.overall);
      ratings.set(row.business_id, list);
    }
  }
  const registered: MarketListing[] = rows
    .map((row) => {
      const scores = ratings.get(row.id) ?? [];
      return {
        id: row.id,
        name: row.name,
        category: row.category,
        latitude: row.latitude,
        longitude: row.longitude,
        distanceMeters: straightLineMeters(
          { latitude: input.latitude, longitude: input.longitude },
          { latitude: row.latitude, longitude: row.longitude },
        ),
        kind: "registered" as const,
        verified: row.verified,
        address: row.address || null,
        phone: row.phone || null,
        rating: average(scores),
        reviewCount: scores.length,
      };
    })
    .filter((item) => item.distanceMeters <= input.radiusMeters);

  let listings = [...registered, ...mapped];
  const minimum = input.minRating;
  if (minimum != null) {
    listings = listings.filter((item) => item.kind === "registered" && item.rating != null && item.rating >= minimum);
  }
  listings.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return {
    listings: listings.slice(0, 80),
    infrastructure: infrastructure.status === "success" || infrastructure.status === "partial" ? infrastructure.status : "error",
    registeredAvailable: Boolean(supabase),
  };
}

export async function loadCustomerEvidence(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  category: BusinessCategory;
  areaLabel: string;
}): Promise<CustomerEvidence> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      status: "unavailable",
      reviewCount: null,
      demandCount: null,
      registeredBusinesses: null,
      complaints: [],
      requestedServices: [],
      period: null,
      areaLabel: input.areaLabel,
      note: "Customer reviews and demand requests need Supabase before they can be read. Mapped facilities and population are separate.",
      summary: null,
    };
  }
  const rows = (await loadRegistered(input.category)).filter((row) => straightLineMeters(
    { latitude: input.latitude, longitude: input.longitude },
    { latitude: row.latitude, longitude: row.longitude },
  ) <= input.radiusMeters);
  const ids = rows.map((row) => row.id);
  const { data: reviews } = ids.length
    ? await supabase.from("business_reviews_public").select("pricing,availability,service_quality,accessibility,missing_items,created_at").in("business_id", ids)
    : { data: [] };
  const { data: demand } = await supabase.from("demand_requests_public").select("description,latitude,longitude,created_at").eq("category", input.category).limit(300);
  const nearbyDemand = (demand ?? []).filter((row) => straightLineMeters(
    { latitude: input.latitude, longitude: input.longitude },
    { latitude: row.latitude, longitude: row.longitude },
  ) <= Math.max(input.radiusMeters, 2000));
  const scored: ReviewScores[] = (reviews ?? []).map((row) => ({
    pricing: row.pricing,
    availability: row.availability,
    serviceQuality: row.service_quality,
    accessibility: row.accessibility,
    missingItems: row.missing_items ?? "",
  }));
  const reviewCount = scored.length;
  const demandCount = nearbyDemand.length;
  const dates = [...(reviews ?? []), ...nearbyDemand].map((row) => row.created_at).filter(Boolean).sort();
  return {
    status: evidenceStatus(reviewCount, demandCount),
    reviewCount,
    demandCount,
    registeredBusinesses: rows.length,
    complaints: aggregateThemes(scored),
    requestedServices: demandTally(nearbyDemand.map((row) => row.description ?? "")),
    period: dates.length ? `${new Date(dates[0]).toLocaleDateString()} – ${new Date(dates[dates.length - 1]).toLocaleDateString()}` : null,
    areaLabel: input.areaLabel,
    note: reviewCount < 5
      ? "Fewer than five reviews are on record. These notes describe submissions, not the market."
      : "Counts come from submitted reviews and demand requests. They are not a survey of everyone who lives here.",
    summary: null,
  };
}

export { coarseCoordinate };
