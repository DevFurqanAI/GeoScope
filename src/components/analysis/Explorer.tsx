"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Home, LocateFixed, Store, Users } from "lucide-react";
import { AnalysisResults, storeAnalysis } from "@/components/analysis/AnalysisResults";
import { MapPanel } from "@/components/map/MapPanel";
import {
  BUSINESS_CATEGORIES,
  FACILITY_LABELS,
  LIVING_PRIORITIES,
  RADII,
  type BusinessCategory,
  type LivingPriority,
  type Purpose,
  type RadiusMeters,
} from "@/config/categories";
import type { AnalysisResult, Facility } from "@/types/analysis";

type Hit = { name: string; latitude: number; longitude: number };

const DEFAULT_CENTER: [number, number] = [33.6844, 73.0479];

const PURPOSE_UI = {
  living: { label: "Living", icon: Home },
  business: { label: "Business", icon: Store },
  property: { label: "Property", icon: Building2 },
  community: { label: "Community", icon: Users },
} as const;

const DEFAULT_VISIBLE: Record<Purpose, string[]> = {
  living: ["hospital", "clinic", "doctors", "pharmacy", "school", "college", "university", "supermarket", "convenience", "park", "bus_stop", "station"],
  business: [],
  property: ["hospital", "clinic", "pharmacy", "school", "supermarket", "convenience", "bus_stop", "station", "park", "fuel"],
  community: ["hospital", "clinic", "pharmacy", "school", "college", "university", "bus_stop", "station", "supermarket", "convenience"],
};

export function Explorer({
  tileUrl,
  attribution,
  initial,
}: {
  tileUrl: string;
  attribution: string;
  initial: {
    query?: string;
    latitude?: number;
    longitude?: number;
    name?: string;
    purpose?: Purpose;
    radius?: RadiusMeters;
    category?: BusinessCategory;
    autostart?: boolean;
  };
}) {
  const [query, setQuery] = useState(initial.query ?? "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [point, setPoint] = useState<{ lat: number; lng: number; name: string } | null>(
    initial.latitude != null && initial.longitude != null
      ? { lat: initial.latitude, lng: initial.longitude, name: initial.name || "Selected map location" }
      : null,
  );
  const [radius, setRadius] = useState<RadiusMeters>(initial.radius ?? 1000);
  const [purpose, setPurpose] = useState<Purpose>(initial.purpose ?? "living");
  const [category, setCategory] = useState<BusinessCategory>(initial.category ?? "pharmacy");
  const [priorities, setPriorities] = useState<LivingPriority[]>([]);
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [flyToken, setFlyToken] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [visible, setVisible] = useState<string[]>(DEFAULT_VISIBLE.living);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshot = sessionStorage.getItem("geoscope.reopen");
      if (snapshot) {
        sessionStorage.removeItem("geoscope.reopen");
        try {
          const stored = JSON.parse(snapshot) as AnalysisResult;
          setResult(stored);
          setPoint({ lat: stored.location.latitude, lng: stored.location.longitude, name: stored.location.name });
          setStatus(`Saved snapshot from ${new Date(stored.analyzedAt).toLocaleString()}. Run a fresh assessment to retrieve current data.`);
          return;
        } catch {
          setStatus(null);
        }
      }
      if (initial.autostart && point) void analyze(point);
    }, 0);
    return () => window.clearTimeout(timer);
    // The initial autostart is an explicit link action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => Object.keys(FACILITY_LABELS), []);

  async function search(event?: React.FormEvent) {
    event?.preventDefault();
    setSearching(true);
    setSearchError(null);
    setHits([]);
    try {
      const response = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setSearchError(payload.error || "Place search is temporarily unavailable. Select the location on the map instead.");
        return;
      }
      setHits(payload.results ?? []);
      if (!payload.results?.length) setSearchError("No matching place was found. Try another name or choose the point on the map.");
    } catch {
      setSearchError("Place search is temporarily unavailable. Select the location on the map instead.");
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    if (!initial.query) return;
    const timer = window.setTimeout(() => void search(), 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.query]);

  function chooseHit(hit: Hit) {
    setPoint({ lat: hit.latitude, lng: hit.longitude, name: hit.name });
    setHits([]);
    setFlyToken((value) => value + 1);
    setResult(null);
  }

  function chooseMap(lat: number, lng: number) {
    setPoint((current) => ({
      lat,
      lng,
      name: current && Math.abs(current.lat - lat) < 0.00001 && Math.abs(current.lng - lng) < 0.00001 ? current.name : "Selected map location",
    }));
    setResult(null);
  }

  function useManual() {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setStatus("Enter a latitude between -90 and 90 and a longitude between -180 and 180.");
      return;
    }
    setPoint({ lat, lng, name: "Entered coordinates" });
    setFlyToken((value) => value + 1);
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setStatus("This browser cannot share your current location. Search or choose a point on the map.");
      return;
    }
    setLocating(true);
    setStatus("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPoint({ lat: position.coords.latitude, lng: position.coords.longitude, name: "Your current location" });
        setFlyToken((value) => value + 1);
        setLocating(false);
        setStatus(null);
      },
      () => {
        setLocating(false);
        setStatus("Location permission was not granted. Search or choose a point on the map.");
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  async function analyze(target = point) {
    if (!target) {
      setStatus("Choose a location before analyzing it.");
      return;
    }
    setLoading(true);
    setSaveMessage(null);
    setStatus("Retrieving mapped businesses and facilities...");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: target.lat,
          longitude: target.lng,
          name: target.name,
          radiusMeters: radius,
          purpose,
          businessCategory: purpose === "business" ? category : null,
          priorities: purpose === "living" ? priorities : [],
          explain: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setStatus(payload.error || "The analysis could not be completed. Your selected location is unchanged.");
        return;
      }
      const analysis = payload.analysis as AnalysisResult;
      setResult(analysis);
      storeAnalysis(analysis);
      const defaults = purpose === "business"
        ? [...(BUSINESS_CATEGORIES[category].competitors), ...(BUSINESS_CATEGORIES[category].complements)]
        : DEFAULT_VISIBLE[purpose];
      setVisible(defaults);
      setStatus(analysis.providers.find((item) => item.id === "infrastructure")?.status === "error"
        ? analysis.providers.find((item) => item.id === "infrastructure")?.message ?? "Mapped facilities could not be retrieved."
        : "Analyzing nearby services is complete.");
    } catch {
      setStatus("The analysis could not be completed. Your selected location is unchanged.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!result) return;
    setSaveMessage(null);
    const response = await fetch("/api/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locationName: result.location.name,
        latitude: result.location.latitude,
        longitude: result.location.longitude,
        radiusMeters: result.radiusMeters,
        purpose: result.purpose,
        businessCategory: result.businessCategory,
        analysisResult: result,
        sourceMetadata: result.providers,
      }),
    });
    const payload = await response.json();
    if (response.status === 401) {
      router.push("/login?next=/explore");
      return;
    }
    setSaveMessage(payload.message || payload.error || "The assessment could not be saved.");
  }

  function toggleCategory(categoryId: string) {
    setVisible((current) => current.includes(categoryId) ? current.filter((item) => item !== categoryId) : [...current, categoryId]);
  }

  return (
    <div className={`explorer${collapsed ? " collapsed" : ""}`}>
      <aside className="panel" aria-label="Location analysis">
        <div className="panel-body">
        <div className="panel-top">
          <button className="btn secondary" type="button" onClick={() => setCollapsed(true)}>Map only</button>
        </div>
        <h1>Analyze a location</h1>
        <p className="step-kicker">1. Where?</p>
        <form className="stack" onSubmit={search}>
          <label className="sr-only" htmlFor="place">City, address, neighborhood, or landmark</label>
          <div className="search-row">
            <input id="place" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="City, address, or landmark" />
            <button className="btn" type="submit" disabled={searching}>{searching ? "Searching…" : "Search"}</button>
          </div>
        </form>
        {searchError ? <p className="status error" role="status">{searchError}</p> : null}
        {hits.length ? (
          <ul className="facility-list">
            {hits.map((hit) => (
              <li key={`${hit.latitude}-${hit.longitude}-${hit.name}`}>
                <button className="btn secondary" type="button" onClick={() => chooseHit(hit)}>{hit.name}</button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="place-lock">
          <strong>{point ? point.name : "No location selected"}</strong>
          <span>{point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : "Search, or click the map."}</span>
        </div>
        <button className="btn secondary" type="button" onClick={useCurrentLocation} disabled={locating} style={{ marginTop: "0.55rem" }}>
          <LocateFixed size={16} /> {locating ? "Finding you…" : "Use my location"}
        </button>

        <p className="step-kicker">2. What are you planning?</p>
        <div className="purpose-grid" role="group" aria-label="Purpose">
          {(Object.keys(PURPOSE_UI) as Purpose[]).map((value) => {
            const Icon = PURPOSE_UI[value].icon;
            return (
              <button key={value} type="button" aria-pressed={purpose === value} onClick={() => setPurpose(value)}>
                <Icon size={16} /> {PURPOSE_UI[value].label}
              </button>
            );
          })}
        </div>

        <p className="step-kicker">3. Surrounding area</p>
        <div className="choices segment" role="radiogroup" aria-label="Analysis radius">
          {RADII.map((value) => (
            <label key={value}>
              <input type="radio" name="radius" checked={radius === value} onChange={() => setRadius(value)} />
              {value >= 1000 ? `${value / 1000} km` : `${value} m`}
            </label>
          ))}
        </div>
        <p className="muted">Straight-line distance, unless a driving estimate is shown later.</p>

        {purpose === "business" ? (
          <div className="field">
            <label htmlFor="category">Business category</label>
            <select id="category" value={category} onChange={(event) => setCategory(event.target.value as BusinessCategory)}>
              {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => (
                <option key={value} value={value}>{BUSINESS_CATEGORIES[value].label}</option>
              ))}
            </select>
          </div>
        ) : null}

        {purpose === "living" ? (
          <details>
            <summary>Emphasize what matters for living here</summary>
            <div className="choices">
              {LIVING_PRIORITIES.map((priority) => (
                <label key={priority}>
                  <input
                    type="checkbox"
                    checked={priorities.includes(priority)}
                    onChange={() => setPriorities((current) => current.includes(priority) ? current.filter((item) => item !== priority) : [...current, priority])}
                  />
                  {priority}
                </label>
              ))}
            </div>
          </details>
        ) : null}

        <details>
          <summary>Advanced settings</summary>
          <div className="stack">
            <label htmlFor="lat">Latitude</label>
            <input id="lat" value={manualLat} onChange={(event) => setManualLat(event.target.value)} inputMode="decimal" />
            <label htmlFor="lng">Longitude</label>
            <input id="lng" value={manualLng} onChange={(event) => setManualLng(event.target.value)} inputMode="decimal" />
            <button className="btn secondary" type="button" onClick={useManual}>Use these coordinates</button>
          </div>
        </details>

        <details>
          <summary>Places shown on the map</summary>
          <div className="choices" aria-label="Map categories">
            {categories.map((item) => (
              <label key={item}>
                <input type="checkbox" checked={visible.includes(item)} onChange={() => toggleCategory(item)} />
                {FACILITY_LABELS[item as keyof typeof FACILITY_LABELS]}
              </label>
            ))}
          </div>
        </details>

        {result ? (
          <AnalysisResults
            result={result}
            onSave={() => void save()}
            saveMessage={saveMessage}
            onRevise={() => {
              document.getElementById("place")?.scrollIntoView({ block: "center" });
              document.getElementById("place")?.focus();
            }}
          />
        ) : null}
        </div>
        <div className="analyze-dock">
          <button className="btn block" type="button" onClick={() => void analyze()} disabled={loading || !point}>
            {loading ? "Analyzing nearby services…" : "Analyze location"}
          </button>
          {status ? <p className={status.toLowerCase().includes("could not") || status.toLowerCase().includes("busy") ? "status error" : "status"} role="status">{status}</p> : null}
        </div>
      </aside>
      <div className="explorer-map">
        <div className="map-tools">
          {collapsed ? <button className="btn" type="button" onClick={() => setCollapsed(false)}>Show panel</button> : null}
        </div>
        <MapPanel
          center={point ? [point.lat, point.lng] : DEFAULT_CENTER}
          zoom={point ? 14 : 11}
          marker={point ? { lat: point.lat, lng: point.lng } : null}
          radiusMeters={point ? radius : undefined}
          facilities={result?.facilities ?? []}
          visibleCategories={visible}
          flyToken={flyToken}
          tileUrl={tileUrl}
          attribution={attribution}
          onSelect={chooseMap}
        />
        <div className="map-key">
          <div className="legend">
            <span><i className="swatch" style={{ background: "#7c4a28" }} /> Selected location</span>
            <span><i className="swatch" style={{ background: "#D97706" }} /> Competitor</span>
            <span><i className="swatch" style={{ background: "#0E7490" }} /> Complementary</span>
            <span><i className="swatch" style={{ background: "#a08068" }} /> Other mapped place</span>
          </div>
          <p className="muted">Mapped places, not a demand heatmap. © OpenStreetMap contributors.</p>
        </div>
      </div>
    </div>
  );
}

export type { Facility };
