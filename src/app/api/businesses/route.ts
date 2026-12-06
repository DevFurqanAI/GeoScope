import { NextResponse } from "next/server";
import { businessSchema } from "@/lib/validation/schemas";
import { createServerSupabase } from "@/lib/supabase/server";

async function client() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, userId: null as string | null };
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

export async function GET(request: Request) {
  const { supabase, userId } = await client();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured.", businesses: [] }, { status: 503 });
  const mine = new URL(request.url).searchParams.get("mine") === "1";
  if (mine && !userId) return NextResponse.json({ error: "Sign in to see your listings." }, { status: 401 });
  const query = mine
    ? supabase.from("businesses").select("id,name,category,description,latitude,longitude,address,phone,public_email,hours,offerings,photo_urls,verified,created_at,owner_id").eq("owner_id", userId ?? "").order("created_at", { ascending: false })
    : supabase.from("businesses").select("id,name,category,description,latitude,longitude,address,phone,public_email,hours,offerings,photo_urls,verified,created_at").order("created_at", { ascending: false });
  const { data, error } = await query.limit(100);
  if (error) return NextResponse.json({ error: "Business listings could not be read. Apply the marketplace migration." }, { status: 500 });
  return NextResponse.json({ businesses: data ?? [] });
}

export async function POST(request: Request) {
  const { supabase, userId } = await client();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (!userId) return NextResponse.json({ error: "Sign in to register a business." }, { status: 401 });
  const parsed = businessSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the business details." }, { status: 400 });
  const body = parsed.data;
  const { data, error } = await supabase.from("businesses").insert({
    owner_id: userId,
    name: body.name,
    category: body.category,
    description: body.description,
    latitude: body.latitude,
    longitude: body.longitude,
    address: body.address,
    phone: body.phone,
    public_email: body.publicEmail,
    hours: body.hours,
    offerings: body.offerings,
    photo_urls: body.photoUrls,
  }).select("id").single();
  if (error) return NextResponse.json({ error: "The business could not be saved." }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
