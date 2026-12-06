import type { BusinessCategory } from "@/config/categories";

export type ReviewScores = {
  pricing: number | null;
  availability: number | null;
  serviceQuality: number | null;
  accessibility: number | null;
  missingItems: string;
};

export type ThemeCount = { theme: string; count: number };

const THEMES = [
  ["High prices", "pricing"],
  ["Limited availability", "availability"],
  ["Poor service", "serviceQuality"],
  ["Accessibility problems", "accessibility"],
] as const;

export function aggregateThemes(reviews: ReviewScores[]): ThemeCount[] {
  const counts = new Map<string, number>();
  for (const [label] of THEMES) counts.set(label, 0);
  let missing = 0;
  for (const review of reviews) {
    if (review.pricing != null && review.pricing <= 2) counts.set("High prices", (counts.get("High prices") ?? 0) + 1);
    if (review.availability != null && review.availability <= 2) counts.set("Limited availability", (counts.get("Limited availability") ?? 0) + 1);
    if (review.serviceQuality != null && review.serviceQuality <= 2) counts.set("Poor service", (counts.get("Poor service") ?? 0) + 1);
    if (review.accessibility != null && review.accessibility <= 2) counts.set("Accessibility problems", (counts.get("Accessibility problems") ?? 0) + 1);
    if (review.missingItems.trim()) missing += 1;
  }
  const rows = [...counts.entries()].map(([theme, count]) => ({ theme, count })).filter((row) => row.count > 0);
  if (missing > 0) rows.push({ theme: "Missing products or services", count: missing });
  return rows.sort((a, b) => b.count - a.count);
}

export function demandTally(descriptions: string[]): ThemeCount[] {
  const buckets: { label: string; words: string[] }[] = [
    { label: "Night or late hours", words: ["night", "late", "24"] },
    { label: "Lower prices", words: ["afford", "cheap", "price", "expensive"] },
    { label: "More choice nearby", words: ["need", "missing", "none", "limited"] },
  ];
  return buckets
    .map((bucket) => ({
      theme: bucket.label,
      count: descriptions.filter((text) => bucket.words.some((word) => text.toLowerCase().includes(word))).length,
    }))
    .filter((row) => row.count > 0);
}

export function evidenceStatus(reviewCount: number, demandCount: number): "insufficient" | "available" {
  return reviewCount >= 5 || demandCount >= 5 ? "available" : "insufficient";
}

export function coarseCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

export type EvidenceCategory = BusinessCategory;
