import { BUSINESS_CATEGORIES, FACILITY_LABELS, type FacilityCategory } from "@/config/categories";
import { formatDistance, formatPeople, residentsPerCompetitor } from "@/lib/analytics/spatial";
import type { AnalysisResult, Narrative } from "@/types/analysis";

function nearestSentence(result: AnalysisResult, categories: FacilityCategory[], label: string): string | null {
  const matches = result.facilities.filter((facility) => categories.includes(facility.category));
  if (!matches.length) return `No ${label} were mapped within ${formatDistance(result.radiusMeters)}. This does not confirm that none exist.`;
  const nearest = matches[0];
  const name = nearest.name ? ` (${nearest.name})` : "";
  return `${matches.length} mapped ${label} within the area. The nearest is ${formatDistance(nearest.distanceMeters)} in a straight line${name}.`;
}

export function deterministicNarrative(result: AnalysisResult): Narrative {
  const strengths: string[] = [];
  const limitations: string[] = [];
  const recommendations: string[] = [];
  const questions = [
    "Walk the area and confirm which mapped places are actually open.",
    "Location-specific flood hazard assessment is not currently available. Ask the local authority before relying on this site.",
  ];

  if (result.population) {
    strengths.push(
      `WorldPop models about ${formatPeople(result.population.estimatedResidents)} residents inside this area${result.population.year ? ` for ${result.population.year}` : ""}. That is a residential estimate, not footfall.`,
    );
  } else {
    limitations.push("Population information is currently unavailable, so resident context was left out.");
  }

  if (result.environment?.temperatureC != null) {
    limitations.push(
      `The current model estimate is ${Math.round(result.environment.temperatureC)}°C${result.environment.observedAt ? ` at ${result.environment.observedAt}` : ""}. One reading does not describe the climate.`,
    );
  }

  if (result.elevationMeters != null) {
    limitations.push(`Dataset elevation at the point is about ${Math.round(result.elevationMeters)} m. That does not show whether the land is safe to build on.`);
  }

  if (result.purpose === "business" && result.businessCategory) {
    const config = BUSINESS_CATEGORIES[result.businessCategory];
    const competition = result.competition;
    if (competition && competition.competitorCount === 0) {
      limitations.push("No competitors mapped — field verification required.");
    } else if (competition) {
      strengths.push(
        `${competition.competitorCount} mapped ${config.label.toLowerCase()} competitors are inside the area, about ${competition.densityPerSqKm?.toFixed(1)} per km².`,
      );
      const ratio = residentsPerCompetitor(result.population?.estimatedResidents ?? null, competition.competitorCount);
      if (ratio != null) {
        limitations.push(
          `There are about ${formatPeople(ratio)} modeled residents for each mapped competitor. This ratio is not market demand.`,
        );
      }
    }
    const complement = nearestSentence(result, [...config.complements], "complementary facilities");
    if (complement) {
      if (complement.startsWith("No ")) limitations.push(complement);
      else strengths.push(complement);
    }
    recommendations.push(`Visit the nearest mapped ${config.label.toLowerCase()} competitors and note what they actually offer.`);
    recommendations.push("Check local permits, rent, and visibility in person before treating this map as a business case.");
    questions.push("Are the mapped competitors still operating, and are there unmapped ones nearby?");
  } else {
    const healthcare = nearestSentence(result, ["hospital", "clinic", "doctors", "pharmacy"], "healthcare facilities");
    const schools = nearestSentence(result, ["school", "college", "university"], "education facilities");
    const shops = nearestSentence(result, ["supermarket", "convenience"], "grocery shops");
    for (const sentence of [healthcare, schools, shops]) {
      if (!sentence) continue;
      if (sentence.startsWith("No ")) limitations.push(sentence);
      else strengths.push(sentence);
    }
    recommendations.push("Use the distances as a shortlist, then confirm hours, quality, and the route you would actually walk or drive.");
  }

  if (!strengths.length) {
    strengths.push("The map still shows the selected area and any facilities OpenStreetMap returned.");
  }

  const summary = result.assessment.score == null
    ? `${result.location.name} was analyzed for ${result.purposeLabel.toLowerCase()} within ${formatDistance(result.radiusMeters)}. The combined assessment was withheld because essential evidence is missing.`
    : `${result.location.name} shows ${result.assessment.bandLabel.toLowerCase()} for ${result.purposeLabel.toLowerCase()} within ${formatDistance(result.radiusMeters)}${result.assessment.partial ? ", using only the indicators that were available" : ""}.`;

  return {
    summary,
    strengths: strengths.slice(0, 4),
    limitations: limitations.slice(0, 5),
    recommendations: recommendations.slice(0, 4),
    questionsToVerify: questions.slice(0, 5),
    source: "deterministic",
  };
}

export function categoryLabelList(categories: readonly FacilityCategory[]): string {
  return categories.map((category) => FACILITY_LABELS[category]).join(", ");
}
