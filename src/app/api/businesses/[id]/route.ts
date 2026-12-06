import { NextResponse } from "next/server";
import { businessSchema } from "@/lib/validation/schemas";
import { createServerSupabase } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: business, error } = await supabase.from("businesses").select("id,name,category,description,latitude,longitude,address,phone,public_email,hours,offerings,photo_urls,verified,created_at").eq("id", id).maybeSingle();
  if (error || !business) return NextResponse.json({ error: "That business was not found." }, { status: 404 });
  const { data: reviews } = await supabase.from("business_reviews_public").select("id,overall,pricing,availability,service_quality,accessibility,body,missing_items,created_at").eq("business_id", id).order("created_at", { ascending: false });
  const { data: userData } = await supabase.auth.getUser();
  let mine = null;
  let owned = false;
  if (userData.user) {
    const { data } = await supabase.from("business_reviews").select("id,overall,pricing,availability,service_quality,accessibility,body,missing_items,status").eq("business_id", id).eq("user_id", userData.user.id).eq("status", "active").maybeSingle();
    mine = data;
    const { data: ownedRow } = await supabase.from("businesses").select("id").eq("id", id).eq("owner_id", userData.user.id).maybeSingle();
    owned = Boolean(ownedRow);
  }
  return NextResponse.json({
    business: { ...business, owned },
    reviews: reviews ?? [],
    mine,
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return NextResponse.json({ error: "Sign in to edit this business." }, { status: 401 });
  const parsed = businessSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the business details." }, { status: 400 });
  const body = parsed.data;
  const { data, error } = await supabase.from("businesses").update({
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
  }).eq("id", id).eq("owner_id", userData.user.id).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "The listing could not be updated." }, { status: 403 });
  return NextResponse.json({ id: data.id });
}
