import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/config/env";

export async function GET() {
  if (!supabaseConfigured()) return NextResponse.json({ configured: false, user: null });
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ configured: false, user: null });
  const { data } = await supabase.auth.getUser();
  return NextResponse.json({
    configured: true,
    user: data.user ? { id: data.user.id, email: data.user.email ?? "" } : null,
  });
}

export async function POST() {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Sign-in is not configured." }, { status: 503 });
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
