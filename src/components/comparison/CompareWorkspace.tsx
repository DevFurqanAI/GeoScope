"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
    const response = await fetch("/api/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: draft.query }),
    });
    const payload = await response.json();
    const hit = payload.results?.[0];
    if (!response.ok || !hit) {
      setStatus(payload.error || "That place could not be found. Enter coordinates instead.");
      return;
    }
    setDraft({ ...draft, name: hit.name, lat: String(hit.latitude), lng: String(hit.longitude) });
  }

  async function run() {
    const drafts = [first, second];
    if (drafts.some((draft) => !Number.isFinite(Number(draft.lat)) || !Number.isFinite(Number(draft.lng)))) {
      setStatus("Set both locations before comparing them.");
      return;
    }
    setBusy(true);
    setStatus("Retrieving mapped businesses and facilities for both locations...");
    try {
      const responses = await Promise.all(drafts.map((draft) => fetch("/api/analyze", {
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
      })));
      const payloads = await Promise.all(responses.map((response) => response.json()));
      if (responses.some((response) => !response.ok)) {
        setStatus(payloads.find((payload) => payload.error)?.error || "One of the locations could not be analyzed.");
        return;
      }
      setFirst({ ...first, result: payloads[0].analysis });
      setSecond({ ...second, result: payloads[1].analysis });
      setStatus("Both locations were analyzed with the same purpose and radius.");
    } catch {
      setStatus("The comparison could not be completed. The locations you entered are unchanged.");
    } finally {
      setBusy(false);
    }
  }

  const report = first.result && second.result ? compareAnalyses(first.result, second.result) : null;

  async function saveComparison() {
    if (!first.result || !second.result) return;
    const saved = await Promise.all([first.result, second.result].map((analysis) => fetch("/api/assessments", {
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
    }).then(async (response) => ({ ok: response.ok, body: await response.json(), status: response.status }))));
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
    const blob = new Blob([JSON.stringify({ first: first.result, second: second.result, report }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "geoscope-comparison.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page stack">
      <h1>Compare two locations</h1>
      <p className="lede">Both places are analyzed for the same purpose and radius. The notes describe measurable differences. They do not declare a universally better location.</p>
      <fieldset className="control-block">
        <legend>Purpose</legend>
        <div className="choices purpose">
          {(Object.keys(PURPOSE_LABELS) as Purpose[]).map((value) => (
            <label key={value}><input type="radio" name="purpose" checked={purpose === value} onChange={() => setPurpose(value)} />{PURPOSE_LABELS[value]}</label>
          ))}
        </div>
      </fieldset>
      <fieldset className="control-block">
        <legend>Radius</legend>
        <div className="choices segment">
          {RADII.map((value) => (
            <label key={value}><input type="radio" name="radius" checked={radius === value} onChange={() => setRadius(value)} />{value >= 1000 ? `${value / 1000} km` : `${value} m`}</label>
          ))}
        </div>
      </fieldset>
      {purpose === "business" ? (
        <label>Business category
          <select value={category} onChange={(event) => setCategory(event.target.value as BusinessCategory)}>
            {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => <option key={value} value={value}>{BUSINESS_CATEGORIES[value].label}</option>)}
          </select>
        </label>
      ) : null}
      <div className="split-compare">
        <LocationDraft title="Location A" draft={first} setDraft={setFirst} onSearch={() => void locate(first, setFirst)} tileUrl={tileUrl} attribution={attribution} />
        <LocationDraft title="Location B" draft={second} setDraft={setSecond} onSearch={() => void locate(second, setSecond)} tileUrl={tileUrl} attribution={attribution} />
      </div>
      <button className="btn" type="button" onClick={() => void run()} disabled={busy}>{busy ? "Analyzing both locations…" : "Compare these locations"}</button>
      {status ? <p className="status" role="status">{status}</p> : null}
      {report && first.result && second.result ? (
        <section className="stack">
          <h2>Measured differences</h2>
          <ul>{report.notes.map((note) => <li key={note}>{note}</li>)}</ul>
          <table className="source-table">
            <thead><tr><th>Measure</th><th>{first.result.location.name}</th><th>{second.result.location.name}</th></tr></thead>
            <tbody>
              <tr><td>Estimated residents</td><td>{formatPeople(first.result.population?.estimatedResidents ?? null)}</td><td>{formatPeople(second.result.population?.estimatedResidents ?? null)}</td></tr>
              <tr><td>Mapped places</td><td>{first.result.facilities.length}</td><td>{second.result.facilities.length}</td></tr>
              <tr><td>Mapped competitors</td><td>{first.result.competition?.competitorCount ?? "n/a"}</td><td>{second.result.competition?.competitorCount ?? "n/a"}</td></tr>
              <tr><td>Nearest mapped hospital</td><td>{formatDistance(first.result.counts.find((item) => item.category === "hospital")?.nearestMeters ?? null)}</td><td>{formatDistance(second.result.counts.find((item) => item.category === "hospital")?.nearestMeters ?? null)}</td></tr>
              <tr><td>Preliminary assessment</td><td>{first.result.assessment.score ?? first.result.assessment.bandLabel}</td><td>{second.result.assessment.score ?? second.result.assessment.bandLabel}</td></tr>
            </tbody>
          </table>
          <p className="muted">{report.scoreComparable ? "These scores use the same available indicators." : "Do not treat the scores as equivalent if the available indicators differ."}</p>
          <div className="choices">
            <button className="btn" type="button" onClick={() => void saveComparison()}>Save comparison</button>
            <button className="btn secondary" type="button" onClick={exportComparison}>Download comparison JSON</button>
            <button className="btn secondary" type="button" onClick={() => window.print()}>Print comparison</button>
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
  onSearch,
  tileUrl,
  attribution,
}: {
  title: string;
  draft: Draft;
  setDraft: (draft: Draft) => void;
  onSearch: () => void;
  tileUrl: string;
  attribution: string;
}) {
  const lat = Number(draft.lat);
  const lng = Number(draft.lng);
  const ready = Number.isFinite(lat) && Number.isFinite(lng);
  return (
    <section className="stack">
      <h2>{title}</h2>
      <label htmlFor={`${title}-q`}>Place name</label>
      <input id={`${title}-q`} value={draft.query} onChange={(event) => setDraft({ ...draft, query: event.target.value })} />
      <button className="btn secondary" type="button" onClick={onSearch}>Find place</button>
      <details>
        <summary>Coordinates</summary>
        <label htmlFor={`${title}-lat`}>Latitude</label>
        <input id={`${title}-lat`} value={draft.lat} onChange={(event) => setDraft({ ...draft, lat: event.target.value, result: null })} />
        <label htmlFor={`${title}-lng`}>Longitude</label>
        <input id={`${title}-lng`} value={draft.lng} onChange={(event) => setDraft({ ...draft, lng: event.target.value, result: null })} />
      </details>
      <div className="compare-map">
        <MapPanel
          center={ready ? [lat, lng] : [33.6844, 73.0479]}
          zoom={ready ? 13 : 5}
          marker={ready ? { lat, lng } : null}
          radiusMeters={ready ? 1000 : undefined}
          facilities={draft.result?.facilities ?? []}
          tileUrl={tileUrl}
          attribution={attribution}
          draggable={false}
          onSelect={(nextLat, nextLng) => setDraft({ ...draft, lat: String(nextLat), lng: String(nextLng), name: "Selected map location", result: null })}
        />
      </div>
      {draft.result ? <p>{draft.result.narrative.summary}</p> : null}
    </section>
  );
}
