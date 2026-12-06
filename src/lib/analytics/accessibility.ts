import { GROUP_CATEGORIES, type LivingPriority } from "@/config/categories";
import { clamp } from "@/lib/analytics/spatial";

export function distanceScore(meters: number | null, goodMeters: number, poorMeters: number): number | null {
  if (meters == null || !Number.isFinite(meters)) return null;
  if (meters <= goodMeters) return 100;
  if (meters >= poorMeters) return 15;
  const t = (meters - goodMeters) / (poorMeters - goodMeters);
  return Math.round(100 - t * 85);
}

export function nearestMeters(lookup: Map<string, number | null>, keys: readonly string[]): number | null {
  let best: number | null = null;
  for (const key of keys) {
    const value = lookup.get(key) ?? null;
    if (value == null) continue;
    if (best == null || value < best) best = value;
  }
  return best;
}

export function livingGroupMeters(lookup: Map<string, number | null>, group: LivingPriority): number | null {
  return nearestMeters(lookup, GROUP_CATEGORIES[group]);
}

export function complementScore(count: number): number {
  if (count <= 0) return 30;
  if (count <= 2) return 55;
  if (count <= 6) return 78;
  return 88;
}

export function populationContextScore(residents: number, target: number): number {
  if (target <= 0) return 50;
  const ratio = residents / target;
  if (ratio >= 1.4) return 90;
  if (ratio >= 0.7) return 75;
  if (ratio >= 0.35) return 55;
  return 35;
}

export function competitionContextScore(density: number, ideal: number, spread: number): number {
  const penalty = (Math.abs(density - ideal) / Math.max(spread, 0.1)) * 45;
  return clamp(Math.round(100 - penalty), 20, 90);
}
