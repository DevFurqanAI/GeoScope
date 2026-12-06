import { NextResponse } from "next/server";
import { runAnalysis } from "@/lib/analytics/pipeline";
import { loadCustomerEvidence } from "@/lib/marketplace/listings";
import { rememberInflight } from "@/lib/cache/memory";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { analyzeRequestSchema } from "@/lib/validation/schemas";
import type { BusinessCategory, LivingPriority, Purpose } from "@/config/categories";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!rateLimit(`analyze:${clientKey(request)}`, 8, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many analyses were requested. Wait a few minutes and try again." },
      { status: 429 },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The analysis request could not be read." }, { status: 400 });
  }
  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Check the location, radius, and purpose.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const input = parsed.data;
  const key = JSON.stringify({
    latitude: Number(input.latitude.toFixed(5)),
    longitude: Number(input.longitude.toFixed(5)),
    radiusMeters: input.radiusMeters,
    purpose: input.purpose,
    businessCategory: input.businessCategory ?? null,
    priorities: input.priorities ?? [],
    explain: input.explain !== false,
  });
  try {
    const analysis = structuredClone(await rememberInflight(key, () =>
      runAnalysis({
        latitude: input.latitude,
        longitude: input.longitude,
        name: input.name,
        radiusMeters: input.radiusMeters,
        purpose: input.purpose as Purpose,
        businessCategory: (input.businessCategory as BusinessCategory | null | undefined) ?? null,
        priorities: (input.priorities ?? []) as LivingPriority[],
        explain: input.explain !== false,
      }),
    ));
    if (input.purpose === "business" && input.businessCategory) {
      try {
        analysis.customerEvidence = await loadCustomerEvidence({
          latitude: input.latitude,
          longitude: input.longitude,
          radiusMeters: input.radiusMeters,
          category: input.businessCategory as BusinessCategory,
          areaLabel: input.name,
        });
      } catch {
        analysis.customerEvidence = {
          status: "unavailable",
          reviewCount: null,
          demandCount: null,
          registeredBusinesses: null,
          complaints: [],
          requestedServices: [],
          period: null,
          areaLabel: input.name,
          note: "Customer reviews and demand requests could not be loaded. The location analysis above is unchanged.",
          summary: null,
        };
      }
    }
    return NextResponse.json({ analysis });
  } catch {
    return NextResponse.json(
      { error: "The analysis could not be completed. Your selected location is unchanged." },
      { status: 500 },
    );
  }
}
