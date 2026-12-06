import { describe, expect, it } from "vitest";
import { aggregateThemes, coarseCoordinate, demandTally, evidenceStatus } from "@/lib/marketplace/aggregate";

describe("customer evidence aggregation", () => {
  it("counts low scores and does not treat a blank score as a complaint", () => {
    const themes = aggregateThemes([
      { pricing: 1, availability: null, serviceQuality: 5, accessibility: 2, missingItems: "insulin" },
      { pricing: 4, availability: 2, serviceQuality: null, accessibility: null, missingItems: "" },
    ]);
    expect(themes.find((row) => row.theme === "High prices")?.count).toBe(1);
    expect(themes.find((row) => row.theme === "Limited availability")?.count).toBe(1);
    expect(themes.find((row) => row.theme === "Poor service")).toBeUndefined();
    expect(themes.find((row) => row.theme === "Missing products or services")?.count).toBe(1);
  });

  it("withholds a market reading when few contributions exist", () => {
    expect(evidenceStatus(4, 2)).toBe("insufficient");
    expect(evidenceStatus(5, 0)).toBe("available");
  });

  it("rounds a point to about one kilometre", () => {
    expect(coarseCoordinate(31.52041)).toBe(31.52);
    expect(demandTally(["We need a pharmacy open at night"]).some((row) => row.theme === "Night or late hours")).toBe(true);
  });
});
