import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { saveAssessmentSchema } from "@/lib/validation/schemas";

async function requireUser() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, user: null, error: NextResponse.json({ error: "Saved work needs Supabase to be configured." }, { status: 503 }) };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { supabase, user: null, error: NextResponse.json({ error: "Sign in to save this assessment." }, { status: 401 }) };
  }
  return { supabase, user: data.user, error: null };
}

export async function GET() {
  const { supabase, user, error } = await requireUser();
  if (error || !supabase || !user) return error;
  const { data, error: queryError } = await supabase
    .from("assessments")
    .select("id, location_name, latitude, longitude, radius_meters, purpose, business_category, methodology_version, created_at")
    .order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Saved assessments could not be loaded." }, { status: 500 });
  return NextResponse.json({ assessments: data });
}

export async function POST(request: Request) {
  const { supabase, user, error } = await requireUser();
  if (error || !supabase || !user) return error;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The assessment could not be read." }, { status: 400 });
  }
  const parsed = saveAssessmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "The assessment is missing required fields." }, { status: 400 });
  const input = parsed.data;
  const { data, error: insertError } = await supabase
    .from("assessments")
    .insert({
      user_id: user.id,
      location_name: input.locationName,
      latitude: input.latitude,
      longitude: input.longitude,
      radius_meters: input.radiusMeters,
      purpose: input.purpose,
      business_category: input.businessCategory,
      analysis_result: input.analysisResult,
      source_metadata: input.sourceMetadata,
      methodology_version: "2026.1",
    })
    .select("id, created_at")
    .single();
  if (insertError) return NextResponse.json({ error: "The assessment could not be saved." }, { status: 500 });
  await supabase.from("saved_locations").insert({
    user_id: user.id,
    name: input.locationName,
    latitude: input.latitude,
    longitude: input.longitude,
  });
  return NextResponse.json({ assessment: data, message: "Your assessment was saved successfully." });
}

export async function DELETE(request: Request) {
  const { supabase, user, error } = await requireUser();
  if (error || !supabase || !user) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose an assessment to delete." }, { status: 400 });
  const { error: deleteError } = await supabase.from("assessments").delete().eq("id", id).eq("user_id", user.id);
  if (deleteError) return NextResponse.json({ error: "The assessment could not be deleted." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const { supabase, user, error } = await requireUser();
  if (error || !supabase || !user) return error;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The new name could not be read." }, { status: 400 });
  }
  const id = body && typeof body === "object" && "id" in body ? String((body as { id: unknown }).id) : "";
  const name = body && typeof body === "object" && "name" in body ? String((body as { name: unknown }).name).trim() : "";
  if (!id || !name || name.length > 180) return NextResponse.json({ error: "Enter a shorter name." }, { status: 400 });
  const { error: updateError } = await supabase
    .from("assessments")
    .update({ location_name: name })
    .eq("id", id)
    .eq("user_id", user.id);
  if (updateError) return NextResponse.json({ error: "The name could not be updated." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
