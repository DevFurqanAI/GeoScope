import {
  BUSINESS_CATEGORIES,
  FACILITY_LABELS,
  PURPOSE_LABELS,
  type BusinessCategory,
  type FacilityCategory,
  type LivingPriority,
  type Purpose,
} from "@/config/categories";
import {
  competitionContextScore,
  complementScore,
  distanceScore,
  livingGroupMeters,
  nearestMeters,
  populationContextScore,
} from "@/lib/analytics/accessibility";
import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { Assessment, AssessmentBand, Indicator } from "@/types/analysis";

const DISCLAIMER =
  "This preliminary location assessment is a transparent decision-support heuristic. It is not a probability of success, a valuation, or a professional site recommendation.";

const BANDS: Record<AssessmentBand, string> = {
  favorable: "Favorable indicators",
  mixed: "Mixed indicators",
  limited: "Limited favorable indicators",
  insufficient: "Insufficient data",
};

type Draft = Omit<Indicator, "effectiveWeight" | "contribution"> & { score: number | null; include: boolean };

export type ScoreInput = {
  purpose: Purpose;
  businessCategory: BusinessCategory | null;
  infrastructureOk: boolean;
  areaSqKm: number;
  nearest: Map<FacilityCategory, number | null>;
  counts: Map<FacilityCategory, number>;
  residents: number | null;
  priorities: LivingPriority[];
};

function countOf(counts: Map<FacilityCategory, number>, keys: readonly string[]): number {
  return keys.reduce((sum, key) => sum + (counts.get(key as FacilityCategory) ?? 0), 0);
}

function bandFor(score: number | null): AssessmentBand {
  if (score == null) return "insufficient";
  if (score >= 70) return "favorable";
  if (score >= 45) return "mixed";
  return "limited";
}

function finalize(drafts: Draft[], minimumIncluded: number): Assessment {
  const included = drafts.filter((item) => item.include && item.score != null);
  const weightSum = included.reduce((sum, item) => sum + item.weight, 0);
  const enough = included.length >= minimumIncluded && weightSum > 0;
  const raw = enough
    ? Math.round(included.reduce((sum, item) => sum + (item.score ?? 0) * item.weight, 0) / weightSum)
    : null;
  const score = raw == null ? null : Math.max(0, Math.min(95, raw));
  const band = bandFor(score);
  const excluded = drafts.filter((item) => !item.include).map((item) => item.name);
  const partial = enough && excluded.length > 0;
  const indicators: Indicator[] = drafts.map((item) => {
    const effectiveWeight = enough && item.include && weightSum > 0 ? item.weight / weightSum : null;
    return {
      id: item.id,
      name: item.name,
      value: item.value,
      displayValue: item.displayValue,
      unit: item.unit,
      method: item.method,
      weight: item.weight,
      effectiveWeight,
      source: item.source,
      status: item.status,
      explanation: item.explanation,
      contribution: effectiveWeight != null && item.score != null ? Math.round(item.score * effectiveWeight) : null,
    };
  });
  return { score, partial, band, bandLabel: BANDS[band], excluded, indicators, disclaimer: DISCLAIMER };
}

function mappedDistanceDraft(id: string, name: string, meters: number | null, weight: number, good: number, poor: number, source: string): Draft {
  const score = meters == null ? 25 : distanceScore(meters, good, poor);
  return {
    id,
    name,
    value: meters,
    displayValue: meters == null ? "None mapped in the selected area" : formatDistance(meters),
    unit: "meters, straight-line",
    method: `Closer than ${good} m scores higher. Farther than ${poor} m scores lower. Empty mapped results stay low and still need a field check.`,
    weight,
    source,
    status: "available",
    explanation: meters == null
      ? `No mapped ${name.toLowerCase()} was found inside the selected radius. OpenStreetMap may be incomplete.`
      : `The nearest mapped match is ${formatDistance(meters)} in a straight line.`,
    score,
    include: true,
  };
}

export function assessLocation(input: ScoreInput): Assessment {
  if (!input.infrastructureOk) {
    return finalize([
      {
        id: "infrastructure",
        name: "Mapped infrastructure",
        value: null,
        displayValue: "Unavailable",
        unit: "facilities",
        method: "Requires a successful OpenStreetMap retrieval.",
        weight: 1,
        source: "OpenStreetMap",
        status: "unavailable",
        explanation: "The combined assessment is withheld because mapped facilities could not be retrieved.",
        score: null,
        include: false,
      },
    ], 1);
  }

  if (input.purpose === "business" && input.businessCategory) {
    const config = BUSINESS_CATEGORIES[input.businessCategory];
    const competitorCount = countOf(input.counts, config.competitors);
    const complementCount = countOf(input.counts, config.complements);
    const transit = nearestMeters(input.nearest, ["bus_stop", "station"]);
    const density = input.areaSqKm > 0 ? competitorCount / input.areaSqKm : null;
    const target = config.populationTarget * (input.areaSqKm / Math.PI);
    const competitionInclude = competitorCount > 0 && density != null;
    const drafts: Draft[] = [
      mappedDistanceDraft("access", "Mapped transit access", transit, 0.25, 400, 2000, "OpenStreetMap"),
      {
        id: "complements",
        name: "Relevant complementary facilities",
        value: complementCount,
        displayValue: `${complementCount} mapped`,
        unit: "mapped facilities",
        method: "Count of configured complementary categories inside the radius.",
        weight: 0.25,
        source: "OpenStreetMap",
        status: "available",
        explanation: complementCount
          ? `${complementCount} mapped complementary facilities (${config.complements.map((item) => FACILITY_LABELS[item]).join(", ")}). Presence is context, not proof of customers.`
          : "No complementary facilities were mapped. That is not proof they are absent.",
        score: complementScore(complementCount),
        include: true,
      },
      {
        id: "population",
        name: "Residential population context",
        value: input.residents,
        displayValue: input.residents == null ? "Unavailable" : formatPeople(input.residents),
        unit: "estimated residents",
        method: "Modeled residents compared with a category target scaled to the analysis area. Not demand.",
        weight: 0.25,
        source: "WorldPop",
        status: input.residents == null ? "unavailable" : "available",
        explanation: input.residents == null
          ? "Population was excluded because the estimate is unavailable. It was not treated as zero."
          : `About ${formatPeople(input.residents)} modeled residents are inside the analysis area.`,
        score: input.residents == null ? null : populationContextScore(input.residents, target),
        include: input.residents != null,
      },
      {
        id: "competition",
        name: "Mapped competitive environment",
        value: competitionInclude ? density : null,
        displayValue: competitorCount === 0 ? "No competitors mapped" : `${density?.toFixed(1)} per km²`,
        unit: "mapped competitors per km²",
        method: "Density near the category's illustrative ideal scores higher. Zero mapped competitors are excluded rather than treated as an opportunity.",
        weight: 0.25,
        source: "OpenStreetMap",
        status: competitorCount === 0 ? "partial" : "available",
        explanation: competitorCount === 0
          ? "No competitors mapped — field verification required."
          : `${competitorCount} mapped competitors. A moderate mapped density is treated as more informative than a very sparse or very crowded map.`,
        score: competitionInclude && density != null
          ? competitionContextScore(density, config.idealCompetitorDensity, config.densitySpread)
          : null,
        include: competitionInclude,
      },
    ];
    return finalize(drafts, 2);
  }

  const groups: { id: LivingPriority; name: string; good: number; poor: number }[] = [
    { id: "healthcare", name: "Healthcare access", good: 800, poor: 3000 },
    { id: "education", name: "Education access", good: 800, poor: 3000 },
    { id: "shopping", name: "Everyday shopping", good: 600, poor: 2500 },
    { id: "transportation", name: "Mapped public transport", good: 400, poor: 2000 },
    { id: "recreation", name: "Parks", good: 600, poor: 2500 },
  ];
  const priorityBoost = new Set(input.priorities);
  const drafts = groups.map((group) => {
    const meters = livingGroupMeters(input.nearest, group.id);
    const weight = priorityBoost.has(group.id) ? 2 : 1;
    const draft = mappedDistanceDraft(group.id, group.name, meters, weight, group.good, group.poor, "OpenStreetMap");
    if (input.purpose === "property" && (group.id === "education" || group.id === "recreation")) {
      draft.weight = priorityBoost.has(group.id) ? 1.2 : 0.7;
    }
    if (input.purpose === "community" && group.id === "shopping") draft.weight = 0.6;
    return draft;
  });

  if (input.purpose !== "living" && input.residents != null) {
    drafts.push({
      id: "population",
      name: "Residential population context",
      value: input.residents,
      displayValue: formatPeople(input.residents),
      unit: "estimated residents",
      method: "Shown as context. It is not used to rank people or neighborhoods for exclusion.",
      weight: 0.5,
      source: "WorldPop",
      status: "available",
      explanation: `About ${formatPeople(input.residents)} modeled residents are inside the analysis area.`,
      score: populationContextScore(input.residents, 8000 * (input.areaSqKm / Math.PI)),
      include: input.purpose === "property",
    });
  }

  const label = PURPOSE_LABELS[input.purpose];
  const assessment = finalize(drafts, 3);
  if (input.purpose === "community") {
    assessment.disclaimer = `${DISCLAIMER} ${label} gaps describe mapped access only. Capacity, opening hours, and need still have to be verified.`;
  }
  return assessment;
}
