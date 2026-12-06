import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/providers/geocoding/nominatim";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { geocodeRequestSchema } from "@/lib/validation/schemas";

export const maxDuration = 30;

export async function POST(request: Request) {
  if (!rateLimit(`geocode:${clientKey(request)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait a moment before searching again." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a place name to search." }, { status: 400 });
  }
  const parsed = geocodeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter at least two characters." }, { status: 400 });
  }
  const result = await searchPlaces(parsed.data.query);
  if (result.status !== "success" || !result.data) {
    return NextResponse.json({ error: result.message, results: [] }, { status: 503 });
  }
  return NextResponse.json({ results: result.data, limitations: result.limitations });
}
