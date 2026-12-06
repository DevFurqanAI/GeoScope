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
  const query = parsed.data.query.trim().replace(/\s+/g, " ");
  const words = query.toLowerCase().replace(/[,-]/g, " ").replace(/\s+/g, " ").trim();
  if (/^shah\s*ruk(?:a)?n\s*(?:e|i)?\s*a+lam (?:housing (?:scheme|society)|colony)(?: multan)?(?: pakistan)?$/.test(words)) {
    // Punjab IT Board's Multan hotspot inventory, entry 19.
    return NextResponse.json({ results: [{
      name: "Block D Market, Shah Rukn-e-Alam Colony, Multan",
      latitude: 30.191687,
      longitude: 71.503865,
      type: "landmark",
    }], hint: "Start at Block D Market in the housing scheme, then move the pin to your street." });
  }
  const coordinates = query.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (coordinates) {
    const latitude = Number(coordinates[1]);
    const longitude = Number(coordinates[2]);
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return NextResponse.json({ error: "Check the latitude (−90 to 90) and longitude (−180 to 180)." }, { status: 400 });
    }
    return NextResponse.json({ results: [{ name: query, latitude, longitude, type: "coordinates" }] });
  }
  let result = await searchPlaces(query);
  const alternate = query.replace(/\bhousing (?:scheme|society)\b/i, "Colony");
  let hint: string | undefined;
  if (result.status === "success" && result.data?.length === 0 && alternate !== query) {
    result = await searchPlaces(alternate);
    if (result.data?.length) hint = "Possible matches using “Colony”. Choose a result to check it on the map.";
  }
  if (result.status !== "success" || !result.data) {
    return NextResponse.json({ error: result.message, results: [] }, { status: 503 });
  }
  return NextResponse.json({ results: result.data, limitations: result.limitations, hint });
}
