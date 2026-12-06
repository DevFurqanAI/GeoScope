"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { AnalysisResult } from "@/types/analysis";

export default function ReportPage() {
  const [result, setResult] = useState<AnalysisResult | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const raw = sessionStorage.getItem("geoscope.analysis");
      if (!raw) return;
      try {
        setResult(JSON.parse(raw) as AnalysisResult);
      } catch {
        setResult(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!result) {
    return (
      <main className="page">
        <p>There is no assessment to print yet.</p>
        <Link className="btn" href="/explore">Analyze a location</Link>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="no-print choices">
        <button className="btn" type="button" onClick={() => window.print()}>Print or save as PDF</button>
        <Link className="btn secondary" href="/explore">Back to the map</Link>
      </div>
      <article className="print-sheet prose">
        <h1>GeoScope location assessment</h1>
        <p>{result.location.name}</p>
        <p>{result.location.latitude.toFixed(5)}, {result.location.longitude.toFixed(5)}</p>
        <p>{result.purposeLabel}{result.businessCategoryLabel ? ` · ${result.businessCategoryLabel}` : ""} · {formatDistance(result.radiusMeters)} straight-line radius · {new Date(result.analyzedAt).toLocaleString()}</p>
        <h2>Findings</h2>
        <p>{result.narrative.summary}</p>
        <ul>{result.narrative.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
        <h2>Metrics</h2>
        <p>Area {result.areaSqKm.toFixed(2)} km². Mapped places {result.facilities.length}. Estimated residents {formatPeople(result.population?.estimatedResidents ?? null)}. Assessment {result.assessment.score == null ? result.assessment.bandLabel : `${result.assessment.score} (${result.assessment.bandLabel})`}.</p>
        {result.competition ? <p>Mapped competitors {result.competition.competitorCount}. {result.competition.note ?? `Density ${result.competition.densityPerSqKm?.toFixed(1)} per km².`}</p> : null}
        <h2>Methodology</h2>
        <p>{result.assessment.disclaimer} Methodology version {result.methodologyVersion}. Distances are straight-line unless a driving estimate is listed.</p>
        <h2>Sources</h2>
        <ul>
          {result.providers.map((provider) => (
            <li key={provider.id}>{provider.label}: {provider.source} ({provider.status}). {provider.limitations[0]}</li>
          ))}
        </ul>
        <h2>Limitations</h2>
        <ul>{result.narrative.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
        <p>{result.floodNote}</p>
        <h2>Recommendations</h2>
        <ul>{result.narrative.recommendations.map((item) => <li key={item}>{item}</li>)}</ul>
      </article>
    </main>
  );
}
