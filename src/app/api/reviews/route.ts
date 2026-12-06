import { NextResponse } from "next/server";
import { reviewReportSchema, reviewSchema, reviewUpdateSchema } from "@/lib/validation/schemas";
import { createServerSupabase } from "@/lib/supabase/server";

async function userClient() {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, userId: null as string | null };
  return { supabase, userId: data.user.id };
}

export async function POST(request: Request) {
  const session = await userClient();
  if (!session) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (!session.userId) return NextResponse.json({ error: "Sign in to review a registered business." }, { status: 401 });
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the review." }, { status: 400 });
  const body = parsed.data;
  const { error } = await session.supabase.from("business_reviews").insert({
    business_id: body.businessId,
    user_id: session.userId,
    overall: body.overall,
    pricing: body.pricing ?? null,
    availability: body.availability ?? null,
    service_quality: body.serviceQuality ?? null,
    accessibility: body.accessibility ?? null,
    body: body.body,
    missing_items: body.missingItems,
    status: "active",
  });
  if (error) {
    const duplicate = error.code === "23505";
    return NextResponse.json({ error: duplicate ? "You already have a review for this business. Edit that review instead." : "The review could not be saved." }, { status: duplicate ? 409 : 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const session = await userClient();
  if (!session?.userId) return NextResponse.json({ error: "Sign in to edit your review." }, { status: 401 });
  const parsed = reviewUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the review." }, { status: 400 });
  const body = parsed.data;
  const { data, error } = await session.supabase.from("business_reviews").update({
    overall: body.overall,
    pricing: body.pricing ?? null,
    availability: body.availability ?? null,
    service_quality: body.serviceQuality ?? null,
    accessibility: body.accessibility ?? null,
    body: body.body,
    missing_items: body.missingItems,
    updated_at: new Date().toISOString(),
  }).eq("id", body.id).eq("user_id", session.userId).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "That review could not be updated." }, { status: 403 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await userClient();
  if (!session?.userId) return NextResponse.json({ error: "Sign in to delete your review." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose a review." }, { status: 400 });
  const { error } = await session.supabase.from("business_reviews").update({ status: "removed" }).eq("id", id).eq("user_id", session.userId);
  if (error) return NextResponse.json({ error: "The review could not be removed." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PUT(request: Request) {
  const session = await userClient();
  if (!session?.userId) return NextResponse.json({ error: "Sign in to report a review." }, { status: 401 });
  const parsed = reviewReportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Add a short reason." }, { status: 400 });
  const { error } = await session.supabase.from("review_reports").insert({
    review_id: parsed.data.reviewId,
    reporter_id: session.userId,
    reason: parsed.data.reason,
  });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "You already reported this review." : "The report could not be saved." }, { status: error.code === "23505" ? 409 : 500 });
  return NextResponse.json({ ok: true });
}
