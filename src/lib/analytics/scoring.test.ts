import { describe, expect, it } from "vitest";
import { assessLocation } from "@/lib/analytics/suitability";
import { distanceScore } from "@/lib/analytics/accessibility";
import {
  areaSqKm,
  analysisPolygon,
  competitorDensity,
  populationDensity,
  residentsPerCompetitor,
  dedupeFeatures,
} from "@/lib/analytics/spatial";
import type { FacilityCategory } from "@/config/categories";

describe("spatial metrics", () => {
  it("calculates a one kilometre circle near pi square kilometres", () => {
    const polygon = analysisPolygon(33.6844, 73.0479, 1000);
    const area = areaSqKm(polygon);
    expect(area).toBeGreaterThan(3);
    expect(area).toBeLessThan(3.3);
  });

  it("does not divide by zero when competitors or area are missing", () => {
    expect(residentsPerCompetitor(1000, 0)).toBeNull();
    expect(residentsPerCompetitor(null, 4)).toBeNull();
    expect(competitorDensity(null, 3)).toBeNull();
    expect(populationDensity(100, 0)).toBeNull();
    expect(competitorDensity(4, 2)).toBe(2);
  });

  it("keeps differently named neighbours separate", () => {
    const features = dedupeFeatures([
      { id: "node/1", name: "Alpha Pharmacy", category: "pharmacy", latitude: 33.68, longitude: 73.04, sourceId: "node/1", geometryType: "node" },
      { id: "node/2", name: "Beta Pharmacy", category: "pharmacy", latitude: 33.6802, longitude: 73.0402, sourceId: "node/2", geometryType: "node" },
    ]);
    expect(features).toHaveLength(2);
  });

  it("merges a node and a way with the same name", () => {
    const features = dedupeFeatures([
      { id: "way/9", name: "City Clinic", category: "clinic", latitude: 33.68, longitude: 73.04, sourceId: "way/9", geometryType: "way" },
      { id: "node/9", name: "City Clinic", category: "clinic", latitude: 33.68005, longitude: 73.04005, sourceId: "node/9", geometryType: "node" },
    ]);
    expect(features).toHaveLength(1);
    expect(features[0]?.geometryType).toBe("node");
  });
});

describe("scoring", () => {
  it("bounds a distance score", () => {
    expect(distanceScore(100, 400, 2000)).toBe(100);
    expect(distanceScore(5000, 400, 2000)).toBe(15);
    const mid = distanceScore(1000, 400, 2000);
    expect(mid).not.toBeNull();
    expect(mid!).toBeGreaterThan(15);
    expect(mid!).toBeLessThan(100);
  });

  it("withholds the score when infrastructure failed", () => {
    const assessment = assessLocation({
      purpose: "living",
      businessCategory: null,
      infrastructureOk: false,
      areaSqKm: 3.14,
      nearest: new Map(),
      counts: new Map(),
      residents: null,
      priorities: [],
    });
    expect(assessment.score).toBeNull();
    expect(assessment.band).toBe("insufficient");
  });

  it("excludes zero mapped competitors instead of scoring them as an opportunity", () => {
    const nearest = new Map<FacilityCategory, number | null>([["bus_stop", 200]]);
    const counts = new Map<FacilityCategory, number>([["hospital", 2], ["clinic", 1]]);
    const assessment = assessLocation({
      purpose: "business",
      businessCategory: "pharmacy",
      infrastructureOk: true,
      areaSqKm: 3.14,
      nearest,
      counts,
      residents: 12000,
      priorities: [],
    });
    const competition = assessment.indicators.find((item) => item.id === "competition");
    expect(competition?.status).toBe("partial");
    expect(competition?.effectiveWeight).toBeNull();
    expect(assessment.partial).toBe(true);
    expect(assessment.score).not.toBeNull();
    expect(assessment.score!).toBeGreaterThanOrEqual(0);
    expect(assessment.score!).toBeLessThanOrEqual(100);
  });

  it("does not treat missing population as zero residents", () => {
    const assessment = assessLocation({
      purpose: "business",
      businessCategory: "cafe",
      infrastructureOk: true,
      areaSqKm: 3.14,
      nearest: new Map([["bus_stop", 300]]),
      counts: new Map<FacilityCategory, number>([["cafe", 2], ["university", 1]]),
      residents: null,
      priorities: [],
    });
    const population = assessment.indicators.find((item) => item.id === "population");
    expect(population?.value).toBeNull();
    expect(population?.status).toBe("unavailable");
    expect(assessment.excluded).toContain("Residential population context");
  });
});
