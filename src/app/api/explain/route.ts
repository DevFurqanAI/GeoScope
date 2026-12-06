import { NextResponse } from "next/server";
import { explainWithGemini } from "@/lib/ai/explain";
import { deterministicNarrative } from "@/lib/analytics/findings";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import type { AnalysisResult } from "@/types/analysis";

export const maxDuration = 30;

export async function POST(request: Request) {
  if (!rateLimit(`explain:${clientKey(request)}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before requesting another explanation." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The explanation request could not be read." }, { status: 400 });
  }
  const analysis = body && typeof body === "object" && "analysis" in body
    ? (body as { analysis: AnalysisResult }).analysis
    : null;
  if (!analysis?.location || !analysis.assessment || !analysis.narrative) {
    return NextResponse.json({ error: "An analysis is required before an explanation." }, { status: 400 });
  }
  try {
    const narrative = (await explainWithGemini(analysis)) ?? deterministicNarrative(analysis);
    return NextResponse.json({ narrative });
  } catch {
    return NextResponse.json({ narrative: deterministicNarrative(analysis) });
  }
}
