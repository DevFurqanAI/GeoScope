"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Bus,
  Calculator,
  ChevronDown,
  CloudSun,
  Download,
  ExternalLink,
  FileText,
  GitCompare,
  MapPin,
  Bookmark,
  Store,
  Users,
} from "lucide-react";
import { CategoryChart, DistanceBandChart } from "@/components/analysis/CategoryChart";
import { coverageRows } from "@/lib/analytics/coverage";
import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { AnalysisResult } from "@/types/analysis";

export function storeAnalysis(result: AnalysisResult) {
  sessionStorage.setItem("geoscope.analysis", JSON.stringify(result));
}

type AreaTab = "overview" | "facilities" | "transport" | "environment" | "community";
type BusinessTab = "market" | "facilities" | "demand" | "simulator" | "environment";

type PublicDemandRow = {
  id: string;
  category: string;
  area_label: string;
  description: string;
  budget_min: number | null;
  budget_max: number | null;
  created_at: string;
};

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
  const isBusiness = result.purpose === "business";
  const [areaTab, setAreaTab] = useState<AreaTab>("overview");
  const [bizTab, setBizTab] = useState<BusinessTab>("market");
  const [openGroup, setOpenGroup] = useState<string | null>(result.counts[0]?.category ?? null);
  const [demandRows, setDemandRows] = useState<PublicDemandRow[]>([]);
  const [demandLoaded, setDemandLoaded] = useState(false);

  const coverage = useMemo(() => coverageRows(result.providers), [result.providers]);
  const grouped = result.counts;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      lat: String(result.location.latitude),
      lng: String(result.location.longitude),
      radius: String(result.radiusMeters),
    });
    if (result.businessCategory) params.set("category", result.businessCategory);
    fetch(`/api/demand?${params}`)
      .then((res) => (res.ok ? res.json() : { requests: [] }))
      .then((payload: { requests?: PublicDemandRow[] }) => {
        if (!cancelled) {
          setDemandRows(payload.requests ?? []);
          setDemandLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDemandRows([]);
          setDemandLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [result.location.latitude, result.location.longitude, result.radiusMeters, result.businessCategory]);

  function exportJson() {
    download(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
      "geoscope-analysis.json",
    );
  }

  function exportCsv() {
    const header = ["name", "category", "distance_meters", "latitude", "longitude", "source", "source_id"];
    const lines = result.facilities.map((facility) =>
      [
        facility.name ?? "",
        facility.categoryLabel,
        Math.round(facility.distanceMeters).toString(),
        facility.latitude.toFixed(6),
        facility.longitude.toFixed(6),
        facility.source,
        facility.sourceId,
      ]
        .map(csvCell)
        .join(","),
    );
    download(
      new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" }),
      "geoscope-facilities.csv",
    );
  }

  const nearestRelevant =
    result.competition?.nearest[0] ??
    result.facilities.slice().sort((a, b) => a.distanceMeters - b.distanceMeters)[0];

  const transitFacilities = useMemo(
    () =>
      result.facilities
        .filter((f) => f.category === "bus_stop" || f.category === "station")
        .sort((a, b) => a.distanceMeters - b.distanceMeters),
    [result.facilities],
  );

  const competitors = useMemo(
    () => result.facilities.filter((f) => f.role === "competitor").sort((a, b) => a.distanceMeters - b.distanceMeters),
    [result.facilities],
  );

  const complements = useMemo(
    () => result.facilities.filter((f) => f.role === "complement").sort((a, b) => a.distanceMeters - b.distanceMeters),
    [result.facilities],
  );

  const metrics = isBusiness
    ? [
        {
          icon: Store,
          label: "Mapped competitors",
          value: result.competition ? String(result.competition.competitorCount) : "Unavailable",
        },
        {
          icon: Building2,
          label: "Complementary places",
          value: result.competition ? String(result.competition.complementCount) : "Unavailable",
        },
        {
          icon: Users,
          label: "Estimated residents",
          value: formatPeople(result.population?.estimatedResidents ?? null),
        },
        {
          icon: MapPin,
          label: "Residents / competitor",
          value:
            result.competition?.residentsPerCompetitor != null
              ? formatPeople(result.competition.residentsPerCompetitor)
              : nearestRelevant
                ? formatDistance(nearestRelevant.distanceMeters)
                : "Not mapped",
        },
      ]
    : [
        { icon: MapPin, label: "Mapped facilities", value: String(result.facilities.length) },
        { icon: Users, label: "Estimated residents", value: formatPeople(result.population?.estimatedResidents ?? null) },
        {
          icon: Bus,
          label: "Nearest transit stop",
          value: transitFacilities[0] ? formatDistance(transitFacilities[0].distanceMeters) : "Not mapped",
        },
        { icon: Building2, label: "Analysis area", value: `${result.areaSqKm.toFixed(2)} km²` },
      ];

  const bandTone =
    result.assessment.band === "favorable"
      ? "bg-[#E6EFE4] text-[#2F5E3C] border-[#C5DCC8]"
      : result.assessment.band === "mixed"
        ? "bg-[#F3EAD6] text-[#8A5014] border-[#E0CFA8]"
        : result.assessment.band === "limited"
          ? "bg-[#F6E3D6] text-[#8F2F16] border-[#E7C4B0]"
          : "bg-[#E7DCCB] text-[#6B5344] border-[#D2C2AD]";

  return (
    <div className="space-y-6">
      {/* Header & Headline Assessment */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#2B1C12] leading-tight">
              {result.location.name}
            </h2>
            <p className="mt-1 text-xs text-[#6B5344] tabular-nums">
              {result.purposeLabel}
              {result.businessCategoryLabel ? ` · ${result.businessCategoryLabel}` : ""}
              {" · "}
              {formatDistance(result.radiusMeters)} straight-line radius
              {" · "}
              {new Date(result.analyzedAt).toLocaleString()}
            </p>
          </div>
          {onRevise ? (
            <button
              className="rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#7C4A28] hover:border-[#7C4A28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              type="button"
              onClick={onRevise}
            >
              Change location
            </button>
          ) : null}
        </div>

        {/* Important summary card first */}
        <section className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(43,28,18,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${bandTone}`}>
              {result.assessment.bandLabel}
              {result.assessment.partial ? " · Partial evidence" : ""}
            </span>
            {result.assessment.score != null ? (
              <span className="font-mono text-xs font-medium text-[#6B5344] tabular-nums">
                Preliminary indicator: {result.assessment.score} / 100
              </span>
            ) : null}
          </div>
          <p className="text-[0.96rem] leading-relaxed text-[#2B1C12]">{result.narrative.summary}</p>
          {result.competition?.note ? (
            <p className="mt-2.5 text-sm font-semibold text-[#7C4A28]">{result.competition.note}</p>
          ) : null}
        </section>
      </header>

      {/* 4-Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article
              key={metric.label}
              className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-3.5 flex flex-col justify-between"
            >
              <span className="flex items-center gap-1.5 text-xs text-[#6B5344]">
                <Icon size={13} className="text-[#7C4A28] shrink-0" />
                <span className="truncate">{metric.label}</span>
              </span>
              <strong className="mt-1.5 text-lg font-semibold text-[#2B1C12] tabular-nums">
                {metric.value}
              </strong>
            </article>
          );
        })}
      </div>

      {/* Navigation Tabs tailored to Journey */}
      {isBusiness ? (
        <>
          <div
            className="flex items-center gap-1 overflow-x-auto border-b border-[#D2C2AD] pb-px"
            role="tablist"
            aria-label="Business intelligence sections"
          >
            {(
              [
                { id: "market", label: "Market overview" },
                { id: "facilities", label: "Nearby facilities" },
                { id: "demand", label: "Demand & insights" },
                { id: "simulator", label: "Break-even model" },
                { id: "environment", label: "Environment" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={bizTab === item.id}
                onClick={() => setBizTab(item.id)}
                className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  bizTab === item.id
                    ? "border-[#7C4A28] text-[#2B1C12] font-semibold"
                    : "border-transparent text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {bizTab === "market" ? (
            <section className="space-y-5">
              <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#2B1C12]">
                    Competition &amp; catchment overview
                  </h3>
                  <span className="text-xs text-[#6B5344] tabular-nums">
                    {result.areaSqKm.toFixed(2)} km² area
                  </span>
                </div>
                {result.competition ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg bg-[#F4EFE6] p-3">
                      <span className="text-xs text-[#6B5344] block">Competitor density</span>
                      <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                        {result.competition.densityPerSqKm != null
                          ? `${result.competition.densityPerSqKm.toFixed(1)} / km²`
                          : "Unavailable"}
                      </strong>
                    </div>
                    <div className="rounded-lg bg-[#F4EFE6] p-3">
                      <span className="text-xs text-[#6B5344] block">Population density</span>
                      <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                        {result.population?.densityPerSqKm != null
                          ? `${Math.round(result.population.densityPerSqKm).toLocaleString()} / km²`
                          : "Unavailable"}
                      </strong>
                    </div>
                    <div className="rounded-lg bg-[#F4EFE6] p-3">
                      <span className="text-xs text-[#6B5344] block">Complementary anchors</span>
                      <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                        {result.competition.complementCount} mapped
                      </strong>
                    </div>
                  </div>
                ) : null}

                {result.competition?.bands.length ? (
                  <div>
                    <h4 className="text-xs font-semibold text-[#6B5344] mb-2">
                      Competitor proximity rings
                    </h4>
                    <DistanceBandChart bands={result.competition.bands} />
                  </div>
                ) : null}
              </div>

              {result.counts.length > 0 ? (
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5">
                  <h3 className="text-base font-semibold text-[#2B1C12] mb-2">
                    Top mapped categories in catchment
                  </h3>
                  <CategoryChart counts={result.counts} />
                </div>
              ) : null}
            </section>
          ) : null}

          {bizTab === "facilities" ? (
            <section className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-4">
                  <h3 className="text-sm font-semibold text-[#2B1C12] mb-2">
                    Mapped competitors ({competitors.length})
                  </h3>
                  {competitors.length === 0 ? (
                    <p className="text-sm text-[#6B5344]">
                      No direct competitors were mapped in this radius. Field verification is recommended.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E7DCCB]">
                      {competitors.slice(0, 10).map((f) => (
                        <li key={f.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                          <div className="min-w-0">
                            <p className="font-medium text-[#2B1C12] truncate">{f.name ?? "Unnamed place"}</p>
                            <p className="text-xs text-[#6B5344]">
                              {f.categoryLabel} · {formatDistance(f.distanceMeters)}
                            </p>
                          </div>
                          <a
                            href={f.osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-[#7C4A28] hover:underline shrink-0 inline-flex items-center gap-1"
                          >
                            OSM <ExternalLink size={11} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-4">
                  <h3 className="text-sm font-semibold text-[#2B1C12] mb-2">
                    Complementary anchors ({complements.length})
                  </h3>
                  {complements.length === 0 ? (
                    <p className="text-sm text-[#6B5344]">
                      No complementary facilities were mapped in this radius.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E7DCCB]">
                      {complements.slice(0, 10).map((f) => (
                        <li key={f.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                          <div className="min-w-0">
                            <p className="font-medium text-[#2B1C12] truncate">{f.name ?? "Unnamed place"}</p>
                            <p className="text-xs text-[#6B5344]">
                              {f.categoryLabel} · {formatDistance(f.distanceMeters)}
                            </p>
                          </div>
                          <a
                            href={f.osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-[#7C4A28] hover:underline shrink-0 inline-flex items-center gap-1"
                          >
                            OSM <ExternalLink size={11} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <FacilityGroups
                grouped={grouped}
                facilities={result.facilities}
                openGroup={openGroup}
                setOpenGroup={setOpenGroup}
              />
            </section>
          ) : null}

          {bizTab === "demand" ? (
            <CommunityAndInsightsPanel
              result={result}
              demandRows={demandRows}
              demandLoaded={demandLoaded}
            />
          ) : null}

          {bizTab === "simulator" ? (
            <BreakEvenCalculator
              estimatedResidents={result.population?.estimatedResidents ?? null}
              categoryLabel={result.businessCategoryLabel ?? "business"}
            />
          ) : null}

          {bizTab === "environment" ? <EnvironmentPanel result={result} /> : null}
        </>
      ) : (
        <>
          <div
            className="flex items-center gap-1 overflow-x-auto border-b border-[#D2C2AD] pb-px"
            role="tablist"
            aria-label="Area analysis sections"
          >
            {(
              [
                { id: "overview", label: "Area overview" },
                { id: "facilities", label: "Nearby facilities" },
                { id: "transport", label: "Transportation" },
                { id: "environment", label: "Environment" },
                { id: "community", label: "Community insights" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={areaTab === item.id}
                onClick={() => setAreaTab(item.id)}
                className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  areaTab === item.id
                    ? "border-[#7C4A28] text-[#2B1C12] font-semibold"
                    : "border-transparent text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {areaTab === "overview" ? (
            <section className="space-y-5">
              {result.counts.length > 0 ? (
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5">
                  <h3 className="text-base font-semibold text-[#2B1C12] mb-2">
                    Mapped facilities by category
                  </h3>
                  <CategoryChart counts={result.counts} />
                </div>
              ) : (
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 text-sm text-[#6B5344]">
                  No facilities were mapped on OpenStreetMap inside this circle. Try increasing the radius or verifying on site.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-4">
                  <h3 className="text-sm font-semibold text-[#2B1C12] mb-2">What works in your favor</h3>
                  <ul className="space-y-1.5 text-sm text-[#6B5344] list-disc pl-4">
                    {result.narrative.strengths.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-4">
                  <h3 className="text-sm font-semibold text-[#2B1C12] mb-2">What to verify on site</h3>
                  <ul className="space-y-1.5 text-sm text-[#6B5344] list-disc pl-4">
                    {result.narrative.questionsToVerify.slice(0, 3).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ) : null}

          {areaTab === "facilities" ? (
            <section className="space-y-4">
              {grouped.length === 0 ? (
                <p className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 text-sm text-[#6B5344]">
                  No facilities were mapped within this area.
                </p>
              ) : (
                <FacilityGroups
                  grouped={grouped}
                  facilities={result.facilities}
                  openGroup={openGroup}
                  setOpenGroup={setOpenGroup}
                />
              )}
            </section>
          ) : null}

          {areaTab === "transport" ? (
            <section className="space-y-4">
              <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#2B1C12]">Mapped public transit stops</h3>
                  <span className="text-xs font-medium text-[#7C4A28] tabular-nums">
                    {transitFacilities.length} within {formatDistance(result.radiusMeters)}
                  </span>
                </div>
                {transitFacilities.length === 0 ? (
                  <p className="text-sm text-[#6B5344]">
                    No bus stops or railway stations were mapped inside this straight-line radius.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E7DCCB]">
                    {transitFacilities.slice(0, 15).map((stop) => (
                      <li key={stop.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#2B1C12] truncate">
                            {stop.name ?? "Unnamed transit stop"}
                          </p>
                          <p className="text-xs text-[#6B5344]">
                            {stop.categoryLabel} · {formatDistance(stop.distanceMeters)} straight-line
                          </p>
                        </div>
                        <a
                          href={stop.osmUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-[#7C4A28] hover:underline shrink-0"
                        >
                          OpenStreetMap
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {result.routes.length > 0 ? (
                <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-5">
                  <h3 className="text-sm font-semibold text-[#2B1C12] mb-2">
                    Selected driving estimates
                  </h3>
                  <ul className="divide-y divide-[#D2C2AD]/60 text-sm">
                    {result.routes.map((route) => (
                      <li key={`${route.category}-${route.name}`} className="py-2 flex justify-between gap-3">
                        <span className="text-[#2B1C12]">{route.name}</span>
                        <span className="text-[#6B5344] tabular-nums">
                          {route.drivingDistanceMeters == null
                            ? `Straight-line ${formatDistance(route.straightLineMeters)}`
                            : `${(route.drivingDistanceMeters / 1000).toFixed(1)} km driving`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          {areaTab === "environment" ? <EnvironmentPanel result={result} /> : null}

          {areaTab === "community" ? (
            <CommunityAndInsightsPanel
              result={result}
              demandRows={demandRows}
              demandLoaded={demandLoaded}
            />
          ) : null}
        </>
      )}

      {/* Expandable Technical Methodology & Data Sources (moved out of primary flow) */}
      <details className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-4 py-2">
        <summary className="flex cursor-pointer items-center justify-between py-2 text-sm font-semibold text-[#2B1C12] list-none">
          <span>Methodology, data sources &amp; limitations</span>
          <ChevronDown size={16} className="text-[#6B5344]" />
        </summary>
        <div className="pt-2 pb-3 space-y-4 border-t border-[#D2C2AD]/70 text-sm">
          <p className="text-xs text-[#6B5344] leading-relaxed">{result.assessment.disclaimer}</p>
          <div>
            <h4 className="text-xs font-semibold text-[#2B1C12] mb-1.5">Data availability</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {coverage.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between rounded-lg bg-[#FFFFFF] border border-[#D2C2AD]/70 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-[#2B1C12]">{row.label}</span>
                  <span className="text-[#6B5344]">{row.detail}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#2B1C12] mb-1.5">Scoring indicators</h4>
            <div className="divide-y divide-[#D2C2AD]/60 rounded-lg border border-[#D2C2AD]/70 bg-[#FFFFFF] px-3">
              {result.assessment.indicators.map((indicator) => (
                <div key={indicator.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <strong className="text-[#2B1C12]">{indicator.name}</strong>
                    <span className="text-[#6B5344]"> — {indicator.displayValue}. {indicator.explanation}</span>
                  </div>
                  <strong className="text-[#7C4A28] tabular-nums shrink-0">
                    {indicator.contribution == null ? "Excluded" : indicator.contribution}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#2B1C12]">Sources &amp; timestamps</h4>
            {result.providers.map((provider) => (
              <div key={provider.id} className="rounded-lg border border-[#D2C2AD]/70 bg-[#FFFFFF] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#2B1C12]">{provider.label}</strong>
                  <span className="text-[#6B5344]">{provider.status}</span>
                </div>
                <p className="text-[#6B5344]">
                  {provider.source} · Retrieved {provider.fetchedAt ? new Date(provider.fetchedAt).toLocaleString() : "n/a"}
                  {provider.datasetVersion ? ` · Dataset ${provider.datasetVersion}` : ""}
                </p>
                <a href={provider.sourceUrl} target="_blank" rel="noreferrer" className="text-[#7C4A28] underline">
                  Provider documentation
                </a>
              </div>
            ))}
          </div>

          <p className="text-xs text-[#6B5344]">
            Map data © OpenStreetMap contributors. Methodology {result.methodologyVersion}.{" "}
            <Link href="/methodology" className="text-[#7C4A28] underline">
              Full methodology
            </Link>
          </p>
        </div>
      </details>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#D2C2AD]">
        <Link
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C4A28] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] transition-colors"
          href="/compare"
          onClick={() => storeAnalysis(result)}
        >
          <GitCompare size={15} /> Compare
        </Link>
        <button
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#2B1C12] hover:border-[#7C4A28] transition-colors cursor-pointer"
          type="button"
          onClick={onSave}
        >
          <Bookmark size={15} className="text-[#7C4A28]" /> Save
        </button>
        <Link
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#2B1C12] hover:border-[#7C4A28] transition-colors"
          href="/report"
          onClick={() => storeAnalysis(result)}
        >
          <FileText size={15} className="text-[#7C4A28]" /> Report
        </Link>
        <button
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2.5 text-xs font-semibold text-[#6B5344] hover:text-[#2B1C12] cursor-pointer"
          type="button"
          onClick={exportJson}
        >
          <Download size={14} /> JSON
        </button>
        <button
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2.5 text-xs font-semibold text-[#6B5344] hover:text-[#2B1C12] cursor-pointer"
          type="button"
          onClick={exportCsv}
        >
          <Download size={14} /> CSV
        </button>
      </div>
      {saveMessage ? (
        <p className="status ok" role="status">
          {saveMessage}
        </p>
      ) : null}
    </div>
  );
}

function FacilityGroups({
  grouped,
  facilities,
  openGroup,
  setOpenGroup,
}: {
  grouped: AnalysisResult["counts"];
  facilities: AnalysisResult["facilities"];
  openGroup: string | null;
  setOpenGroup: (id: string | null) => void;
}) {
  return (
    <div className="space-y-2.5">
      {grouped.map((group) => {
        const isOpen = openGroup === group.category;
        return (
          <div key={group.category} className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenGroup(isOpen ? null : group.category)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F2] transition-colors cursor-pointer"
            >
              <span className="font-semibold text-sm text-[#2B1C12]">{group.label}</span>
              <span className="flex items-center gap-3 text-xs text-[#6B5344] tabular-nums shrink-0">
                <span>
                  {group.count} mapped · nearest {formatDistance(group.nearestMeters)}
                </span>
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {isOpen ? (
              <ul className="divide-y divide-[#E7DCCB] border-t border-[#E7DCCB] px-4">
                {facilities
                  .filter((facility) => facility.category === group.category)
                  .slice(0, 12)
                  .map((facility) => (
                    <li key={facility.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <strong className="font-medium text-[#2B1C12] block truncate">
                          {facility.name ?? "Unnamed mapped place"}
                        </strong>
                        <span className="text-xs text-[#6B5344] tabular-nums">
                          {formatDistance(facility.distanceMeters)} straight-line · OpenStreetMap
                        </span>
                      </div>
                      <a
                        href={facility.osmUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-[#7C4A28] hover:underline shrink-0"
                      >
                        Source
                      </a>
                    </li>
                  ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function EnvironmentPanel({ result }: { result: AnalysisResult }) {
  const rows = [
    {
      label: "Model temperature",
      value: result.environment?.temperatureC == null ? "Unavailable" : `${Math.round(result.environment.temperatureC)}°C`,
    },
    {
      label: "Relative humidity",
      value: result.environment?.humidityPercent == null ? "Unavailable" : `${Math.round(result.environment.humidityPercent)}%`,
    },
    {
      label: "Precipitation",
      value: result.environment?.precipitationMm == null ? "Unavailable" : `${result.environment.precipitationMm} mm`,
    },
    {
      label: "Wind speed",
      value: result.environment?.windSpeedKmh == null ? "Unavailable" : `${Math.round(result.environment.windSpeedKmh)} km/h`,
    },
    {
      label: "PM2.5 particulate",
      value: result.environment?.pm25 == null ? "Unavailable" : String(result.environment.pm25),
    },
    {
      label: "US Air Quality Index",
      value: result.environment?.usAqi == null ? "Unavailable" : String(result.environment.usAqi),
    },
    {
      label: "Dataset elevation",
      value: result.elevationMeters == null ? "Unavailable" : `${Math.round(result.elevationMeters)} m`,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5">
        <div className="flex items-center gap-2 mb-3">
          <CloudSun size={18} className="text-[#7C4A28]" />
          <h3 className="text-base font-semibold text-[#2B1C12]">Current environment &amp; elevation</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {rows.map((row) => (
            <div key={row.label} className="rounded-lg bg-[#FAF7F2] border border-[#E7DCCB] p-3">
              <span className="text-xs text-[#6B5344] block">{row.label}</span>
              <strong className="mt-1 text-base font-semibold text-[#2B1C12] tabular-nums block">
                {row.value}
              </strong>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-[#6B5344] leading-relaxed">{result.floodNote}</p>
        {result.environment?.note ? (
          <p className="mt-1.5 text-xs text-[#6B5344]">{result.environment.note}</p>
        ) : null}
      </div>
    </section>
  );
}

function CommunityAndInsightsPanel({
  result,
  demandRows,
  demandLoaded,
}: {
  result: AnalysisResult;
  demandRows: PublicDemandRow[];
  demandLoaded: boolean;
}) {
  return (
    <section className="space-y-4">
      {result.customerEvidence ? (
        <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#2B1C12]">Expressed customer demand &amp; reviews</h3>
            <Link href="/marketplace" className="text-xs font-semibold text-[#7C4A28] hover:underline">
              Open marketplace
            </Link>
          </div>
          {result.customerEvidence.status === "unavailable" ? (
            <p className="text-sm text-[#6B5344]">{result.customerEvidence.note}</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-[#FAF7F2] p-3">
                  <span className="text-xs text-[#6B5344] block">Reviews analyzed</span>
                  <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                    {result.customerEvidence.reviewCount ?? 0}
                  </strong>
                </div>
                <div className="rounded-lg bg-[#FAF7F2] p-3">
                  <span className="text-xs text-[#6B5344] block">Demand requests</span>
                  <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                    {result.customerEvidence.demandCount ?? 0}
                  </strong>
                </div>
                <div className="rounded-lg bg-[#FAF7F2] p-3">
                  <span className="text-xs text-[#6B5344] block">Registered shops</span>
                  <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                    {result.customerEvidence.registeredBusinesses ?? 0}
                  </strong>
                </div>
              </div>
              {result.customerEvidence.status === "insufficient" ? (
                <p className="text-sm text-[#6B5344]">{result.customerEvidence.note}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {result.customerEvidence.complaints.length > 0 ? (
                    <div className="rounded-lg bg-[#F4EFE6] p-3 text-xs space-y-1">
                      <strong className="text-[#2B1C12] block">Recurring review themes</strong>
                      {result.customerEvidence.complaints.map((c) => (
                        <div key={c.theme} className="flex justify-between text-[#6B5344]">
                          <span>{c.theme}</span>
                          <span className="tabular-nums font-medium">{c.count}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {result.customerEvidence.requestedServices.length > 0 ? (
                    <div className="rounded-lg bg-[#F4EFE6] p-3 text-xs space-y-1">
                      <strong className="text-[#2B1C12] block">Requested services</strong>
                      {result.customerEvidence.requestedServices.map((r) => (
                        <div key={r.theme} className="flex justify-between text-[#6B5344]">
                          <span>{r.theme}</span>
                          <span className="tabular-nums font-medium">{r.count}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </div>
      ) : null}

      {demandLoaded && demandRows.length > 0 ? (
        <div className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-[#2B1C12]">
            Recent local requests submitted nearby ({demandRows.length})
          </h3>
          <ul className="divide-y divide-[#E7DCCB]">
            {demandRows.slice(0, 6).map((row) => (
              <li key={row.id} className="py-2.5 text-sm">
                <p className="font-medium text-[#2B1C12]">{row.description}</p>
                <p className="text-xs text-[#6B5344] mt-0.5">
                  {row.area_label} · {row.category}
                  {row.budget_min != null ? ` · Budget from ${row.budget_min.toLocaleString()}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 space-y-4 text-sm">
        <div>
          <h3 className="font-semibold text-[#2B1C12] mb-1.5">What works in your favor</h3>
          <ul className="list-disc pl-4 space-y-1 text-[#6B5344]">
            {result.narrative.strengths.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-[#2B1C12] mb-1.5">Recommended field checks</h3>
          <ul className="list-disc pl-4 space-y-1 text-[#6B5344]">
            {result.narrative.questionsToVerify.map((item) => (
              <li key={item}>{item}</li>
            ))}
            {result.narrative.recommendations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-[#2B1C12] mb-1.5">What public data cannot show</h3>
          <ul className="list-disc pl-4 space-y-1 text-[#6B5344]">
            {result.narrative.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-[#6B5344]">
          {result.narrative.source === "gemini"
            ? "Summary phrased from the calculated assessment figures."
            : "Summary generated directly from the calculated assessment figures."}
        </p>
      </div>
    </section>
  );
}

function BreakEvenCalculator({
  estimatedResidents,
  categoryLabel,
}: {
  estimatedResidents: number | null;
  categoryLabel: string;
}) {
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState("");
  const [avgOrderValue, setAvgOrderValue] = useState("");
  const [grossMarginPct, setGrossMarginPct] = useState("");
  const [expectedDailyCustomers, setExpectedDailyCustomers] = useState("");

  const fixed = Number(monthlyFixedCosts);
  const ticket = Number(avgOrderValue);
  const margin = Number(grossMarginPct);
  const dailyCustomers = Number(expectedDailyCustomers);

  const validInputs =
    Number.isFinite(fixed) &&
    fixed > 0 &&
    Number.isFinite(ticket) &&
    ticket > 0 &&
    Number.isFinite(margin) &&
    margin > 0 &&
    margin <= 100;

  const grossProfitPerOrder = validInputs ? ticket * (margin / 100) : null;
  const breakEvenOrdersMonth =
    grossProfitPerOrder && grossProfitPerOrder > 0 ? Math.ceil(fixed / grossProfitPerOrder) : null;
  const breakEvenOrdersDay = breakEvenOrdersMonth != null ? breakEvenOrdersMonth / 30 : null;
  const breakEvenRevenue = breakEvenOrdersMonth != null ? breakEvenOrdersMonth * ticket : null;

  const hasCustomerForecast =
    validInputs && Number.isFinite(dailyCustomers) && dailyCustomers > 0 && grossProfitPerOrder != null;
  const projectedMonthlyRevenue = hasCustomerForecast ? dailyCustomers * 30 * ticket : null;
  const projectedMonthlyProfit =
    hasCustomerForecast && grossProfitPerOrder != null ? dailyCustomers * 30 * grossProfitPerOrder - fixed : null;

  return (
    <section className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E7DCCB] text-[#7C4A28]">
          <Calculator size={18} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-[#2B1C12]">
            User-input break-even calculator ({categoryLabel})
          </h3>
          <p className="text-xs text-[#6B5344]">
            Enter your own cost and pricing assumptions below. GeoScope computes exact arithmetic break-even figures from your inputs—it does not predict revenue or footfall.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="sim-fixed" className="block text-xs font-semibold text-[#2B1C12] mb-1">
            Monthly fixed costs (rent, utilities, payroll)
          </label>
          <input
            id="sim-fixed"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="e.g. 250000"
            value={monthlyFixedCosts}
            onChange={(e) => setMonthlyFixedCosts(e.target.value)}
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] tabular-nums focus:border-[#7C4A28] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="sim-ticket" className="block text-xs font-semibold text-[#2B1C12] mb-1">
            Average customer purchase value
          </label>
          <input
            id="sim-ticket"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="e.g. 1200"
            value={avgOrderValue}
            onChange={(e) => setAvgOrderValue(e.target.value)}
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] tabular-nums focus:border-[#7C4A28] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="sim-margin" className="block text-xs font-semibold text-[#2B1C12] mb-1">
            Gross margin (%)
          </label>
          <input
            id="sim-margin"
            type="number"
            min="1"
            max="100"
            inputMode="decimal"
            placeholder="e.g. 35"
            value={grossMarginPct}
            onChange={(e) => setGrossMarginPct(e.target.value)}
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] tabular-nums focus:border-[#7C4A28] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="sim-daily" className="block text-xs font-semibold text-[#2B1C12] mb-1">
            Your estimated daily customers (optional)
          </label>
          <input
            id="sim-daily"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="e.g. 30"
            value={expectedDailyCustomers}
            onChange={(e) => setExpectedDailyCustomers(e.target.value)}
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] tabular-nums focus:border-[#7C4A28] focus:outline-none"
          />
        </div>
      </div>

      {validInputs && breakEvenOrdersMonth != null && breakEvenOrdersDay != null && breakEvenRevenue != null ? (
        <div className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-xs text-[#6B5344] block">Break-even orders / day</span>
              <strong className="text-lg font-semibold text-[#2B1C12] tabular-nums">
                {breakEvenOrdersDay.toFixed(1)}
              </strong>
            </div>
            <div>
              <span className="text-xs text-[#6B5344] block">Break-even orders / month</span>
              <strong className="text-lg font-semibold text-[#2B1C12] tabular-nums">
                {breakEvenOrdersMonth.toLocaleString()}
              </strong>
            </div>
            <div>
              <span className="text-xs text-[#6B5344] block">Break-even monthly revenue</span>
              <strong className="text-lg font-semibold text-[#2B1C12] tabular-nums">
                {Math.round(breakEvenRevenue).toLocaleString()}
              </strong>
            </div>
          </div>

          {hasCustomerForecast && projectedMonthlyRevenue != null && projectedMonthlyProfit != null ? (
            <div className="pt-3 border-t border-[#D2C2AD] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-[#6B5344] block">Monthly revenue at {dailyCustomers}/day</span>
                <strong className="text-base font-semibold text-[#2B1C12] tabular-nums">
                  {Math.round(projectedMonthlyRevenue).toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-xs text-[#6B5344] block">Estimated monthly operating net</span>
                <strong
                  className={`text-base font-semibold tabular-nums ${
                    projectedMonthlyProfit >= 0 ? "text-[#2F5E3C]" : "text-[#8F2F16]"
                  }`}
                >
                  {projectedMonthlyProfit >= 0 ? "+" : ""}
                  {Math.round(projectedMonthlyProfit).toLocaleString()}
                </strong>
              </div>
            </div>
          ) : null}

          {estimatedResidents && estimatedResidents > 0 ? (
            <p className="text-xs text-[#6B5344] pt-1">
              Arithmetic context: {breakEvenOrdersMonth.toLocaleString()} monthly orders equals{" "}
              <strong className="text-[#2B1C12] tabular-nums">
                {((breakEvenOrdersMonth / estimatedResidents) * 100).toFixed(2)}%
              </strong>{" "}
              of the {formatPeople(estimatedResidents)} modeled residents in this radius (one order per resident basis).
            </p>
          ) : null}
        </div>
      ) : (
        <p className="rounded-lg bg-[#F4EFE6] px-4 py-3 text-xs text-[#6B5344]">
          Enter positive values for monthly fixed costs, average purchase value, and gross margin (%) to calculate your break-even point.
        </p>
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
