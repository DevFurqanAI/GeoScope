import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { saveComparisonSchema } from "@/lib/validation/schemas";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Saved work needs Supabase to be configured." }, { status: 503 });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return NextResponse.json({ error: "Sign in to view comparisons." }, { status: 401 });
  const { data, error } = await supabase
    .from("comparisons")
    .select("id, name, first_assessment_id, second_assessment_id, created_at")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Comparisons could not be loaded." }, { status: 500 });
  return NextResponse.json({ comparisons: data });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Saved work needs Supabase to be configured." }, { status: 503 });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return NextResponse.json({ error: "Sign in to save this comparison." }, { status: 401 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The comparison could not be read." }, { status: 400 });
  }
  const parsed = saveComparisonSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Save both assessments before saving the comparison." }, { status: 400 });
  const { data, error } = await supabase
    .from("comparisons")
    .insert({
      user_id: userData.user.id,
      name: parsed.data.name,
      first_assessment_id: parsed.data.firstAssessmentId,
      second_assessment_id: parsed.data.secondAssessmentId,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: "The comparison could not be saved. Save each assessment first." }, { status: 400 });
  return NextResponse.json({ comparison: data, message: "Your comparison was saved." });
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Saved work needs Supabase to be configured." }, { status: 503 });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return NextResponse.json({ error: "Sign in to delete a comparison." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose a comparison to delete." }, { status: 400 });
  const { error } = await supabase.from("comparisons").delete().eq("id", id).eq("user_id", userData.user.id);
  if (error) return NextResponse.json({ error: "The comparison could not be deleted." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
