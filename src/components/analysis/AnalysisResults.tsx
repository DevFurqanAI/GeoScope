"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, MapPin, Store, Users } from "lucide-react";
import { CategoryChart } from "@/components/analysis/CategoryChart";
import { coverageRows } from "@/lib/analytics/coverage";
import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { AnalysisResult } from "@/types/analysis";

export function storeAnalysis(result: AnalysisResult) {
  sessionStorage.setItem("geoscope.analysis", JSON.stringify(result));
}

type Tab = "overview" | "market" | "environment" | "insights" | "sources";

export function AnalysisResults({
  result,
  onSave,
  saveMessage,
  onRevise,
}: {
  result: AnalysisResult;
  onSave: () => void;
  saveMessage: string | null;
  onRevise?: () => void;
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(result.counts[0]?.category ?? null);
  const [tab, setTab] = useState<Tab>("overview");
  const coverage = useMemo(() => coverageRows(result.providers), [result.providers]);
  const grouped = result.counts;
  const marketLabel = result.purpose === "business" ? "Market" : "Facilities";

  function exportJson() {
    download(new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }), "geoscope-analysis.json");
  }

  function exportCsv() {
    const header = ["name", "category", "distance_meters", "latitude", "longitude", "source", "source_id"];
    const lines = result.facilities.map((facility) => [
      facility.name ?? "",
      facility.categoryLabel,
      Math.round(facility.distanceMeters).toString(),
      facility.latitude.toFixed(6),
      facility.longitude.toFixed(6),
      facility.source,
      facility.sourceId,
    ].map(csvCell).join(","));
    download(new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" }), "geoscope-facilities.csv");
  }

  const nearestRelevant = result.competition?.nearest[0]
    ?? result.facilities.slice().sort((a, b) => a.distanceMeters - b.distanceMeters)[0];

  const metrics = result.purpose === "business"
    ? [
        { icon: Store, label: "Mapped competitors", value: result.competition ? String(result.competition.competitorCount) : "Unavailable" },
        { icon: Building2, label: "Relevant nearby facilities", value: result.competition ? String(result.competition.complementCount) : "Unavailable" },
        { icon: Users, label: "Estimated residents", value: formatPeople(result.population?.estimatedResidents ?? null) },
        { icon: MapPin, label: "Nearest relevant facility", value: nearestRelevant ? formatDistance(nearestRelevant.distanceMeters) : "Not mapped" },
      ]
    : [
        { icon: MapPin, label: "Mapped places", value: String(result.facilities.length) },
        { icon: Users, label: "Estimated residents", value: formatPeople(result.population?.estimatedResidents ?? null) },
        { icon: Building2, label: "Nearest mapped place", value: nearestRelevant ? `${nearestRelevant.categoryLabel}, ${formatDistance(nearestRelevant.distanceMeters)}` : "Not mapped" },
        { icon: Store, label: "Analysis area", value: `${result.areaSqKm.toFixed(2)} km²` },
      ];

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "market", label: marketLabel },
    { id: "environment", label: "Environment" },
    { id: "insights", label: "Insights" },
    { id: "sources", label: "Data sources" },
  ];

  return (
    <div className="stack">
      <header className="result-head">
        <h2>{result.location.name}</h2>
        <p className="meta-line">
          {result.purposeLabel}
          {result.businessCategoryLabel ? ` · ${result.businessCategoryLabel}` : ""}
          {" · "}
          {formatDistance(result.radiusMeters)} straight-line radius
          {" · "}
          {new Date(result.analyzedAt).toLocaleString()}
        </p>
        {onRevise ? <button className="btn secondary" type="button" onClick={onRevise}>Change location</button> : null}
      </header>

      <section className="finding">
        <strong>{result.assessment.bandLabel}{result.assessment.partial ? " · partial evidence" : ""}</strong>
        <p>{result.narrative.summary}</p>
        <p className="muted">
          {result.assessment.score == null
            ? "A combined indicator was withheld because essential evidence is missing."
            : `Preliminary indicator ${result.assessment.score}. This is a heuristic from the available inputs, not a forecast or a valuation.`}
        </p>
      </section>

      <div className="metric-grid">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.label} className="metric">
              <span><Icon size={14} /> {metric.label}</span>
              <strong>{metric.value}</strong>
            </article>
          );
        })}
      </div>
      {result.competition?.note ? <p><strong>{result.competition.note}</strong></p> : null}
      {result.customerEvidence ? <CustomerEvidenceBlock evidence={result.customerEvidence} /> : null}

      <div className="tabs" role="tablist" aria-label="Assessment sections">
        {tabs.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>{item.label}</button>
        ))}
      </div>

      {tab === "overview" ? (
        <section>
          <div className="pills" aria-label="Data availability">
            {coverage.map((row) => (
              <span key={row.id} className={`pill ${row.status}`}><i />{row.label}: {row.detail}</span>
            ))}
          </div>
          <CategoryChart counts={result.counts} />
          <p className="muted">{result.assessment.disclaimer}</p>
        </section>
      ) : null}

      {tab === "market" ? (
        <section>
          <h2>{marketLabel}</h2>
          {grouped.length === 0 ? <p>No facilities were mapped within this area.</p> : null}
          {grouped.map((group) => (
            <div key={group.category}>
              <button className="btn secondary" type="button" onClick={() => setOpenGroup(openGroup === group.category ? null : group.category)}>
                {group.label}: {group.count} mapped · nearest {formatDistance(group.nearestMeters)}
              </button>
              {openGroup === group.category ? (
                <ul className="facility-list">
                  {result.facilities.filter((facility) => facility.category === group.category).slice(0, 12).map((facility) => (
                    <li key={facility.id}>
                      <strong>{facility.name ?? "Unnamed mapped place"}</strong>
                      <div className="muted">{formatDistance(facility.distanceMeters)} straight-line · OpenStreetMap · <a href={facility.osmUrl} target="_blank" rel="noreferrer">Source feature</a></div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
          {result.routes.length ? (
            <>
              <h3>Selected driving estimates</h3>
              <ul>
                {result.routes.map((route) => (
                  <li key={`${route.category}-${route.name}`}>
                    {route.name}: {route.drivingDistanceMeters == null ? "driving distance unavailable" : `${(route.drivingDistanceMeters / 1000).toFixed(1)} km driving`}, straight-line {formatDistance(route.straightLineMeters)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}

      {tab === "environment" ? (
        <section>
          <h2>Environment</h2>
          <div className="metric-row"><span>Model temperature</span><strong>{result.environment?.temperatureC == null ? "Unavailable" : `${Math.round(result.environment.temperatureC)}°C`}</strong></div>
          <div className="metric-row"><span>Humidity</span><strong>{result.environment?.humidityPercent == null ? "Unavailable" : `${Math.round(result.environment.humidityPercent)}%`}</strong></div>
          <div className="metric-row"><span>Precipitation</span><strong>{result.environment?.precipitationMm == null ? "Unavailable" : `${result.environment.precipitationMm} mm`}</strong></div>
          <div className="metric-row"><span>Wind</span><strong>{result.environment?.windSpeedKmh == null ? "Unavailable" : `${Math.round(result.environment.windSpeedKmh)} km/h`}</strong></div>
          <div className="metric-row"><span>PM2.5</span><strong>{result.environment?.pm25 == null ? "Unavailable" : result.environment.pm25}</strong></div>
          <div className="metric-row"><span>US AQI</span><strong>{result.environment?.usAqi == null ? "Unavailable" : result.environment.usAqi}</strong></div>
          <div className="metric-row"><span>Dataset elevation</span><strong>{result.elevationMeters == null ? "Unavailable" : `${Math.round(result.elevationMeters)} m`}</strong></div>
          <p>{result.floodNote}</p>
          {result.environment?.note ? <p className="muted">{result.environment.note}</p> : null}
        </section>
      ) : null}

      {tab === "insights" ? (
        <section>
          <h2>What works in your favor</h2>
          <ul>{result.narrative.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
          <h2>What to investigate</h2>
          <ul>{result.narrative.questionsToVerify.map((item) => <li key={item}>{item}</li>)}</ul>
          <ul>{result.narrative.recommendations.map((item) => <li key={item}>{item}</li>)}</ul>
          <h2>What the data cannot tell us</h2>
          <ul>{result.narrative.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
          <p>{result.floodNote}</p>
          <p className="muted">{result.narrative.source === "gemini" ? "This explanation was written from the calculated figures." : "This summary was written directly from the calculated figures."}</p>
        </section>
      ) : null}

      {tab === "sources" ? (
        <section>
          {result.assessment.indicators.map((indicator) => (
            <div key={indicator.id} className="metric-row">
              <span>{indicator.name}: {indicator.displayValue}. {indicator.explanation}</span>
              <strong>{indicator.contribution == null ? "Excluded" : indicator.contribution}</strong>
            </div>
          ))}
          {result.providers.map((provider) => (
            <article key={provider.id}>
              <h3>{provider.label}: {provider.status}</h3>
              <p>{provider.source}. Retrieved {provider.fetchedAt ? new Date(provider.fetchedAt).toLocaleString() : "n/a"}.</p>
              {provider.datasetVersion ? <p>Dataset: {provider.datasetVersion}{provider.datasetDate ? `, ${provider.datasetDate}` : ""}.</p> : null}
              <p><a href={provider.sourceUrl}>Provider documentation</a></p>
              <ul>{provider.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
              {provider.message ? <p>{provider.message}</p> : null}
            </article>
          ))}
          <p>Map data and facility locations © OpenStreetMap contributors. Methodology {result.methodologyVersion}.</p>
        </section>
      ) : null}

      <div className="result-actions">
        <Link className="btn" href="/compare" onClick={() => storeAnalysis(result)}>Compare</Link>
        <button className="btn secondary" type="button" onClick={onSave}>Save assessment</button>
        <Link className="btn secondary" href="/report" onClick={() => storeAnalysis(result)}>Export report</Link>
        <button className="btn secondary" type="button" onClick={exportJson}>JSON</button>
        <button className="btn secondary" type="button" onClick={exportCsv}>CSV</button>
      </div>
      {saveMessage ? <p className="status ok" role="status">{saveMessage}</p> : null}
    </div>
  );
}

function CustomerEvidenceBlock({ evidence }: { evidence: NonNullable<AnalysisResult["customerEvidence"]> }) {
  return (
    <section>
      <h2>Two kinds of evidence</h2>
      <p>Estimated market potential comes from mapped places and modeled population. It is not a count of customers.</p>
      {evidence.status === "unavailable" ? <p>{evidence.note}</p> : (
        <>
          <p><strong>Expressed customer demand</strong> is what people submitted on GeoScope for {evidence.areaLabel}.</p>
          <div className="metric-row"><span>Reviews analyzed</span><strong>{evidence.reviewCount}</strong></div>
          <div className="metric-row"><span>Demand requests</span><strong>{evidence.demandCount}</strong></div>
          <div className="metric-row"><span>Registered businesses</span><strong>{evidence.registeredBusinesses}</strong></div>
          {evidence.period ? <p className="muted">Observation period {evidence.period}.</p> : null}
          {evidence.status === "insufficient" ? <p>{evidence.note}</p> : (
            <>
              {evidence.complaints.length ? <ul>{evidence.complaints.map((item) => <li key={item.theme}>{item.theme}: {item.count}</li>)}</ul> : <p>No recurring complaint theme was counted in this set.</p>}
              {evidence.requestedServices.length ? <ul>{evidence.requestedServices.map((item) => <li key={item.theme}>{item.theme}: {item.count}</li>)}</ul> : null}
            </>
          )}
        </>
      )}
    </section>
  );
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
