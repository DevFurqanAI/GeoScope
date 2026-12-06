import { NextResponse } from "next/server";
import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/config/categories";
import { discoverListings } from "@/lib/marketplace/listings";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { z } from "zod";

const querySchema = z.object({
  latitude: z.coerce.number().gte(-90).lte(90),
  longitude: z.coerce.number().gte(-180).lte(180),
  radiusMeters: z.coerce.number().int().refine((value) => [500, 1000, 2000, 3000, 5000].includes(value)),
  category: z.string().optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
});

export async function GET(request: Request) {
  if (!rateLimit(`market:${clientKey(request)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many marketplace searches. Wait a few minutes." }, { status: 429 });
  }
  const url = new URL(request.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a location, a radius, and a known category." }, { status: 400 });
  }
  const category = parsed.data.category && parsed.data.category in BUSINESS_CATEGORIES
    ? parsed.data.category as BusinessCategory
    : null;
  const result = await discoverListings({
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    radiusMeters: parsed.data.radiusMeters,
    category,
    minRating: parsed.data.minRating ?? null,
  });
  return NextResponse.json(result);
}
