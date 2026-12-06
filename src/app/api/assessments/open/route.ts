import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Saved work needs Supabase to be configured." }, { status: 503 });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return NextResponse.json({ error: "Sign in to open this assessment." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose an assessment." }, { status: 400 });
  const { data, error } = await supabase
    .from("assessments")
    .select("id, location_name, analysis_result, created_at")
    .eq("id", id)
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "That assessment was not found in your workspace." }, { status: 404 });
  return NextResponse.json({ assessment: data });
}
