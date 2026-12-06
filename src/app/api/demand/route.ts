import { NextResponse } from "next/server";
import { coarseCoordinate } from "@/lib/marketplace/aggregate";
import { searchPlaces } from "@/lib/providers/geocoding/nominatim";
import { demandSchema } from "@/lib/validation/schemas";
import { createServerSupabase } from "@/lib/supabase/server";
import { straightLineMeters } from "@/lib/analytics/spatial";

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured.", requests: [] }, { status: 503 });
  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  const radius = Number(url.searchParams.get("radius") ?? 2000);
  let query = supabase.from("demand_requests_public").select("id,category,area_label,description,budget_min,budget_max,created_at,latitude,longitude").order("created_at", { ascending: false }).limit(200);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Demand requests could not be read.", requests: [] }, { status: 500 });
  const requests = (data ?? []).filter((row) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return true;
    return straightLineMeters({ latitude: lat, longitude: lng }, { latitude: row.latitude, longitude: row.longitude }) <= radius;
  });
  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Sign in to submit a local need." }, { status: 401 });
  const parsed = demandSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Describe the need and the area." }, { status: 400 });
  const located = await searchPlaces(parsed.data.areaLabel);
  const hit = located.data?.[0];
  if (!hit) return NextResponse.json({ error: "That area could not be located. Use a neighborhood or city name." }, { status: 400 });
  const { error } = await supabase.from("demand_requests").insert({
    user_id: data.user.id,
    category: parsed.data.category,
    area_label: parsed.data.areaLabel,
    latitude: coarseCoordinate(hit.latitude),
    longitude: coarseCoordinate(hit.longitude),
    description: parsed.data.description,
    budget_min: parsed.data.budgetMin ?? null,
    budget_max: parsed.data.budgetMax ?? null,
  });
  if (error) return NextResponse.json({ error: "The request could not be saved." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
