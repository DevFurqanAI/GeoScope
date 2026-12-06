"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Download, GitCompare, Printer, Search } from "lucide-react";
import { MapPanel } from "@/components/map/MapPanel";
import { BUSINESS_CATEGORIES, PURPOSE_LABELS, RADII, type BusinessCategory, type Purpose, type RadiusMeters } from "@/config/categories";
import { compareAnalyses } from "@/lib/analytics/compare";
import { formatDistance, formatPeople } from "@/lib/analytics/spatial";
import type { AnalysisResult } from "@/types/analysis";

type Draft = { query: string; name: string; lat: string; lng: string; result: AnalysisResult | null };

const empty = (): Draft => ({ query: "", name: "", lat: "", lng: "", result: null });

export function CompareWorkspace({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  const [purpose, setPurpose] = useState<Purpose>("business");
  const [radius, setRadius] = useState<RadiusMeters>(1000);
  const [category, setCategory] = useState<BusinessCategory>("pharmacy");
  const [first, setFirst] = useState<Draft>(empty());
  const [second, setSecond] = useState<Draft>(empty());
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = sessionStorage.getItem("geoscope.analysis");
      if (!stored) return;
      try {
        const analysis = JSON.parse(stored) as AnalysisResult;
        setFirst({
          query: analysis.location.name,
          name: analysis.location.name,
          lat: String(analysis.location.latitude),
          lng: String(analysis.location.longitude),
          result: null,
        });
        setPurpose(analysis.purpose);
        setRadius(analysis.radiusMeters as RadiusMeters);
        if (analysis.businessCategory) setCategory(analysis.businessCategory);
      } catch {
        setStatus(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function locate(draft: Draft, setDraft: (draft: Draft) => void) {
    if (draft.query.trim().length < 2) return;
    const response = await fetch("/api/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: draft.query }),
    });
    const payload = await response.json();
    const hit = payload.results?.[0];
    if (!response.ok || !hit) {
      setStatus(payload.error || "That place could not be found. Click on the map or enter coordinates instead.");
      return;
    }
    setDraft({ ...draft, name: hit.name, lat: String(hit.latitude), lng: String(hit.longitude) });
  }

  async function run() {
    const drafts = [first, second];
    if (drafts.some((draft) => !Number.isFinite(Number(draft.lat)) || !Number.isFinite(Number(draft.lng)))) {
      setStatus("Select or search both locations before comparing them.");
      return;
    }
    setBusy(true);
    setStatus("Retrieving mapped businesses and facilities for both locations...");
    try {
      const responses = await Promise.all(
        drafts.map((draft) =>
          fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: Number(draft.lat),
              longitude: Number(draft.lng),
              name: draft.name || "Selected location",
              radiusMeters: radius,
              purpose,
              businessCategory: purpose === "business" ? category : null,
              priorities: [],
              explain: false,
            }),
          }),
        ),
      );
      const payloads = await Promise.all(responses.map((response) => response.json()));
      if (responses.some((response) => !response.ok)) {
        setStatus(payloads.find((payload) => payload.error)?.error || "One of the locations could not be analyzed.");
        return;
      }
      setFirst({ ...first, result: payloads[0].analysis });
      setSecond({ ...second, result: payloads[1].analysis });
      setStatus("Both locations were analyzed using identical purpose and radius.");
    } catch {
      setStatus("The comparison could not be completed. Your selected locations are unchanged.");
    } finally {
      setBusy(false);
    }
  }

  const report = first.result && second.result ? compareAnalyses(first.result, second.result) : null;

  async function saveComparison() {
    if (!first.result || !second.result) return;
    const saved = await Promise.all(
      [first.result, second.result].map((analysis) =>
        fetch("/api/assessments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locationName: analysis.location.name,
            latitude: analysis.location.latitude,
            longitude: analysis.location.longitude,
            radiusMeters: analysis.radiusMeters,
            purpose: analysis.purpose,
            businessCategory: analysis.businessCategory,
            analysisResult: analysis,
            sourceMetadata: analysis.providers,
          }),
        }).then(async (response) => ({ ok: response.ok, body: await response.json(), status: response.status })),
      ),
    );
    if (saved.some((item) => item.status === 401)) {
      router.push("/login?next=/compare");
      return;
    }
    if (saved.some((item) => !item.ok)) {
      setStatus(saved.find((item) => !item.ok)?.body.error || "Save each assessment before saving the comparison.");
      return;
    }
    const response = await fetch("/api/comparisons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${first.result.location.name} and ${second.result.location.name}`,
        firstAssessmentId: saved[0].body.assessment.id,
        secondAssessmentId: saved[1].body.assessment.id,
      }),
    });
    const payload = await response.json();
    setStatus(payload.message || payload.error);
  }

  function exportComparison() {
    if (!report || !first.result || !second.result) return;
    const blob = new Blob([JSON.stringify({ first: first.result, second: second.result, report }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "geoscope-comparison.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="max-w-3xl space-y-2">
        <p className="text-sm font-medium text-[#7C4A28]">Side-by-side intelligence</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2B1C12]">
          Compare two locations
        </h1>
        <p className="text-base text-[#6B5344] leading-relaxed">
          Both places are evaluated under the same purpose and radius so every metric sits on equal footing.
        </p>
      </header>

      {/* Shared Controls Card */}
      <div className="rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-0.5" role="radiogroup" aria-label="Purpose">
            {(Object.keys(PURPOSE_LABELS) as Purpose[]).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={purpose === value}
                onClick={() => setPurpose(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  purpose === value
                    ? "bg-[#3C2616] text-[#FAF7F2]"
                    : "text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                {PURPOSE_LABELS[value]}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-0.5" role="radiogroup" aria-label="Radius">
            {RADII.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={radius === value}
                onClick={() => setRadius(value)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                  radius === value
                    ? "bg-[#E7DCCB] text-[#2B1C12] font-semibold"
                    : "text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                {value >= 1000 ? `${value / 1000} km` : `${value} m`}
              </button>
            ))}
          </div>

          {purpose === "business" ? (
            <select
              aria-label="Business category"
              value={category}
              onChange={(event) => setCategory(event.target.value as BusinessCategory)}
              className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-xs sm:text-sm font-medium text-[#2B1C12]"
            >
              {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => (
                <option key={value} value={value}>
                  {BUSINESS_CATEGORIES[value].label}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C4A28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          type="button"
          onClick={() => void run()}
          disabled={busy}
        >
          <GitCompare size={16} />
          {busy ? "Analyzing both locations…" : "Compare these locations"}
        </button>
      </div>

      {/* Side-by-Side Location Selectors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LocationDraft
          title="Location A"
          draft={first}
          setDraft={setFirst}
          radius={radius}
          onSearch={() => void locate(first, setFirst)}
          tileUrl={tileUrl}
          attribution={attribution}
        />
        <LocationDraft
          title="Location B"
          draft={second}
          setDraft={setSecond}
          radius={radius}
          onSearch={() => void locate(second, setSecond)}
          tileUrl={tileUrl}
          attribution={attribution}
        />
      </div>

      {status ? (
        <p className="status" role="status">
          {status}
        </p>
      ) : null}

      {/* Comparison Matrix */}
      {report && first.result && second.result ? (
        <section className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-6 sm:p-8 space-y-6 shadow-[0_2px_12px_rgba(43,28,18,0.05)]">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#2B1C12]">Measured differences</h2>
            <ul className="space-y-1.5 text-sm text-[#6B5344] list-disc pl-5">
              {report.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>

          <div className="overflow-x-auto">
            <table className="source-table tabular-nums">
              <thead>
                <tr>
                  <th>Measure</th>
                  <th>{first.result.location.name}</th>
                  <th>{second.result.location.name}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Estimated residents</td>
                  <td>{formatPeople(first.result.population?.estimatedResidents ?? null)}</td>
                  <td>{formatPeople(second.result.population?.estimatedResidents ?? null)}</td>
                </tr>
                <tr>
                  <td>Mapped places</td>
                  <td>{first.result.facilities.length}</td>
                  <td>{second.result.facilities.length}</td>
                </tr>
                <tr>
                  <td>Mapped competitors</td>
                  <td>{first.result.competition?.competitorCount ?? "n/a"}</td>
                  <td>{second.result.competition?.competitorCount ?? "n/a"}</td>
                </tr>
                <tr>
                  <td>Nearest mapped hospital</td>
                  <td>{formatDistance(first.result.counts.find((item) => item.category === "hospital")?.nearestMeters ?? null)}</td>
                  <td>{formatDistance(second.result.counts.find((item) => item.category === "hospital")?.nearestMeters ?? null)}</td>
                </tr>
                <tr>
                  <td>Preliminary assessment</td>
                  <td>{first.result.assessment.score ?? first.result.assessment.bandLabel}</td>
                  <td>{second.result.assessment.score ?? second.result.assessment.bandLabel}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-[#6B5344]">
            {report.scoreComparable
              ? "These scores use the same available indicators."
              : "Do not treat these scores as equivalent where the available data indicators differ."}
          </p>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E7DCCB]">
            <button className="btn" type="button" onClick={() => void saveComparison()}>
              <Bookmark size={15} /> Save comparison
            </button>
            <button className="btn secondary" type="button" onClick={exportComparison}>
              <Download size={15} /> Download JSON
            </button>
            <button className="btn secondary" type="button" onClick={() => window.print()}>
              <Printer size={15} /> Print comparison
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function LocationDraft({
  title,
  draft,
  setDraft,
  radius,
  onSearch,
  tileUrl,
  attribution,
}: {
  title: string;
  draft: Draft;
  setDraft: (draft: Draft) => void;
  radius: RadiusMeters;
  onSearch: () => void;
  tileUrl: string;
  attribution: string;
}) {
  const lat = Number(draft.lat);
  const lng = Number(draft.lng);
  const ready = Number.isFinite(lat) && Number.isFinite(lng) && draft.lat !== "" && draft.lng !== "";

  return (
    <section className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-4 shadow-[0_2px_10px_rgba(43,28,18,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-[#2B1C12]">{title}</h2>
        {ready ? (
          <span className="font-mono text-xs text-[#6B5344] tabular-nums">
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={`${title}-q`} className="sr-only">
          Place name
        </label>
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-1.5 focus-within:border-[#7C4A28]">
          <Search size={14} className="text-[#6B5344] shrink-0" />
          <input
            id={`${title}-q`}
            value={draft.query}
            placeholder="Search neighborhood or city..."
            onChange={(event) => setDraft({ ...draft, query: event.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSearch();
              }
            }}
            className="w-full bg-transparent py-1 text-sm text-[#2B1C12] placeholder:text-[#6B5344]/75 focus:outline-none"
          />
        </div>
        <button
          className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#7C4A28] hover:border-[#7C4A28] whitespace-nowrap cursor-pointer"
          type="button"
          onClick={onSearch}
        >
          Find
        </button>
      </div>

      <div className="h-[260px] rounded-xl overflow-hidden border border-[#D2C2AD] bg-[#E7DCCB]">
        <MapPanel
          center={ready ? [lat, lng] : [33.6844, 73.0479]}
          zoom={ready ? 13 : 5}
          marker={ready ? { lat, lng } : null}
          radiusMeters={ready ? radius : undefined}
          facilities={draft.result?.facilities ?? []}
          tileUrl={tileUrl}
          attribution={attribution}
          draggable={false}
          onSelect={(nextLat, nextLng) =>
            setDraft({
              ...draft,
              lat: String(nextLat),
              lng: String(nextLng),
              name: "Selected map location",
              result: null,
            })
          }
        />
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer font-semibold text-[#6B5344] hover:text-[#2B1C12]">
          Enter coordinates manually
        </summary>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <div>
            <label htmlFor={`${title}-lat`} className="block text-[#6B5344] mb-1">Latitude</label>
            <input
              id={`${title}-lat`}
              value={draft.lat}
              onChange={(event) => setDraft({ ...draft, lat: event.target.value, result: null })}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#2B1C12]"
            />
          </div>
          <div>
            <label htmlFor={`${title}-lng`} className="block text-[#6B5344] mb-1">Longitude</label>
            <input
              id={`${title}-lng`}
              value={draft.lng}
              onChange={(event) => setDraft({ ...draft, lng: event.target.value, result: null })}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#2B1C12]"
            />
          </div>
        </div>
      </details>

      {draft.result ? (
        <p className="rounded-xl bg-[#FAF7F2] border border-[#E7DCCB] p-3 text-sm text-[#2B1C12]">
          {draft.result.narrative.summary}
        </p>
      ) : null}
    </section>
  );
}
