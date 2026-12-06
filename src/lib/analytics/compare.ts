import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { AnalysisResult } from "@/types/analysis";

export type ComparisonReport = {
  sameConfiguration: boolean;
  scoreComparable: boolean;
  notes: string[];
};

function count(result: AnalysisResult, categories: string[]): number {
  return result.counts.filter((item) => categories.includes(item.category)).reduce((sum, item) => sum + item.count, 0);
}

function nearest(result: AnalysisResult, category: string): number | null {
  return result.counts.find((item) => item.category === category)?.nearestMeters ?? null;
}

export function compareAnalyses(first: AnalysisResult, second: AnalysisResult): ComparisonReport {
  const sameConfiguration =
    first.purpose === second.purpose &&
    first.radiusMeters === second.radiusMeters &&
    first.businessCategory === second.businessCategory;
  const notes: string[] = [];
  const a = first.location.name;
  const b = second.location.name;

  if (!sameConfiguration) {
    notes.push("These assessments do not share the same purpose, radius, or business category, so their scores should not be treated as equivalent.");
  }

  const popA = first.population?.estimatedResidents ?? null;
  const popB = second.population?.estimatedResidents ?? null;
  if (popA != null && popB != null) {
    const higher = popA === popB ? null : popA > popB ? a : b;
    if (higher) notes.push(`${higher} has the higher modeled residential population inside the same style of area (${formatPeople(Math.max(popA, popB))} versus ${formatPeople(Math.min(popA, popB))}).`);
  } else if (popA == null || popB == null) {
    notes.push("Population can be compared only where both estimates were available.");
  }

  const compA = first.competition?.competitorCount;
  const compB = second.competition?.competitorCount;
  if (compA != null && compB != null && compA !== compB) {
    const fewer = compA < compB ? a : b;
    notes.push(`${fewer} has fewer mapped competitors (${Math.min(compA, compB)} versus ${Math.max(compA, compB)}). Fewer mapped competitors is not proof of lower competition.`);
  }

  const clinicA = count(first, ["clinic", "doctors"]);
  const clinicB = count(second, ["clinic", "doctors"]);
  if (clinicA !== clinicB) {
    const more = clinicA > clinicB ? a : b;
    notes.push(`${more} has more mapped clinics or doctors' offices within the selected radius (${Math.max(clinicA, clinicB)} versus ${Math.min(clinicA, clinicB)}).`);
  }

  const hospitalA = nearest(first, "hospital");
  const hospitalB = nearest(second, "hospital");
  if (hospitalA != null && hospitalB != null && Math.abs(hospitalA - hospitalB) >= 50) {
    const closer = hospitalA < hospitalB ? a : b;
    notes.push(`${closer} has a shorter straight-line distance to the nearest mapped hospital (${formatDistance(Math.min(hospitalA, hospitalB))} versus ${formatDistance(Math.max(hospitalA, hospitalB))}).`);
  }

  const scoreA = first.assessment.score;
  const scoreB = second.assessment.score;
  const excludedDiffer = first.assessment.excluded.join("|") !== second.assessment.excluded.join("|");
  const scoreComparable = sameConfiguration && scoreA != null && scoreB != null && !excludedDiffer && first.assessment.partial === second.assessment.partial;
  if (scoreA != null && scoreB != null && !scoreComparable) {
    notes.push("The preliminary scores were built from different available indicators, so they are not directly equivalent.");
  } else if (scoreComparable && scoreA != null && scoreB != null && scoreA !== scoreB) {
    const better = scoreA > scoreB ? a : b;
    notes.push(`On the shared preliminary indicator, ${better} aligns more closely with the selected criteria (${Math.max(scoreA, scoreB)} versus ${Math.min(scoreA, scoreB)}). This is not a verdict that one place is universally better.`);
  }

  if (!notes.length) notes.push("The two locations are similar on the measures that were available.");
  return { sameConfiguration, scoreComparable, notes };
}
