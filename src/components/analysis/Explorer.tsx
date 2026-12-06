"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Compass,
  Home,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Search,
  SlidersHorizontal,
  Store,
  Users,
} from "lucide-react";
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

const AREA_PURPOSES = {
  living: { label: "Living", icon: Home },
  property: { label: "Property", icon: Building2 },
  community: { label: "Community", icon: Users },
} as const;

const DEFAULT_VISIBLE: Record<Purpose, string[]> = {
  living: [
    "hospital",
    "clinic",
    "doctors",
    "pharmacy",
    "school",
    "college",
    "university",
    "supermarket",
    "convenience",
    "park",
    "bus_stop",
    "station",
  ],
  business: [],
  property: [
    "hospital",
    "clinic",
    "pharmacy",
    "school",
    "supermarket",
    "convenience",
    "bus_stop",
    "station",
    "park",
    "fuel",
  ],
  community: [
    "hospital",
    "clinic",
    "pharmacy",
    "school",
    "college",
    "university",
    "bus_stop",
    "station",
    "supermarket",
    "convenience",
  ],
};

const QUICK_SPOTS = [
  { name: "Lahore", lat: 31.5204, lng: 74.3587 },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479 },
  { name: "Karachi", lat: 24.8607, lng: 67.0011 },
];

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
  const [searchHint, setSearchHint] = useState<string | null>(null);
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
  const [mapOnly, setMapOnly] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [flyToken, setFlyToken] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [visible, setVisible] = useState<string[]>(DEFAULT_VISIBLE.living);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const router = useRouter();

  const isBusinessMode = purpose === "business";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshot = sessionStorage.getItem("geoscope.reopen");
      if (snapshot) {
        sessionStorage.removeItem("geoscope.reopen");
        try {
          const stored = JSON.parse(snapshot) as AnalysisResult;
          setResult(stored);
          setPurpose(stored.purpose);
          setVisible(stored.purpose === "business" && stored.businessCategory ? [...BUSINESS_CATEGORIES[stored.businessCategory].competitors, ...BUSINESS_CATEGORIES[stored.businessCategory].complements] : DEFAULT_VISIBLE[stored.purpose]);
          if (stored.businessCategory) setCategory(stored.businessCategory);
          setRadius(stored.radiusMeters as RadiusMeters);
          setPoint({ lat: stored.location.latitude, lng: stored.location.longitude, name: stored.location.name });
          setStatus(
            `Saved snapshot from ${new Date(stored.analyzedAt).toLocaleString()}. Run a fresh assessment to retrieve current data.`,
          );
          return;
        } catch {
          setStatus(null);
        }
      }
      if (initial.autostart && point) void analyze(point);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => Object.keys(FACILITY_LABELS), []);

  async function search(event?: React.FormEvent) {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    setSearchError(null);
    setSearchHint(null);
    setHits([]);
    try {
      const response = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setSearchError(payload.error || "Place search is temporarily unavailable. Click the map instead.");
        return;
      }
      setHits(payload.results ?? []);
      setSearchHint(payload.hint ?? null);
      if (!payload.results?.length) {
        setSearchError("No matching place was found. Try another name or click on the map.");
      }
    } catch {
      setSearchError("Place search is temporarily unavailable. Click the map instead.");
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
    setSearchHint(null);
    setSearchError(null);
    setFlyToken((value) => value + 1);
    setResult(null);
  }

  function chooseMap(lat: number, lng: number) {
    setPoint((current) => ({
      lat,
      lng,
      name:
        current && Math.abs(current.lat - lat) < 0.00001 && Math.abs(current.lng - lng) < 0.00001
          ? current.name
          : "Selected map location",
    }));
    setResult(null);
  }

  function useManual() {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!manualLat.trim() || !manualLng.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setStatus("Enter a latitude between -90 and 90 and a longitude between -180 and 180.");
      return;
    }
    setPoint({ lat, lng, name: "Entered coordinates" });
    setResult(null);
    setFlyToken((value) => value + 1);
    setShowOptions(false);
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
        setPoint({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          name: "Your current location",
        });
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
      setStatus("Search a place or click on the map first.");
      return;
    }
    setLoading(true);
    setSaveMessage(null);
    setMapOnly(false);
    setStatus("Retrieving mapped businesses, facilities, population, and environment...");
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
      const defaults =
        purpose === "business"
          ? [...BUSINESS_CATEGORIES[category].competitors, ...BUSINESS_CATEGORIES[category].complements]
          : DEFAULT_VISIBLE[purpose];
      setVisible(defaults);
      setStatus(
        analysis.providers.find((item) => item.id === "infrastructure")?.status === "error"
          ? analysis.providers.find((item) => item.id === "infrastructure")?.message ??
              "Mapped facilities could not be retrieved."
          : null,
      );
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
    setVisible((current) =>
      current.includes(categoryId)
        ? current.filter((item) => item !== categoryId)
        : [...current, categoryId],
    );
  }

  return (
    <div className="explorer flex flex-col bg-[#F4EFE6] lg:h-[calc(100dvh-64px)] lg:overflow-hidden">
      {/* Spacious Top Workspace Command Bar */}
      <div className="border-b border-[#D2C2AD] bg-[#FAF7F2] px-4 sm:px-6 py-3 shrink-0 z-20">
        <div className="mx-auto max-w-[1440px] flex flex-col xl:flex-row xl:items-center gap-3">
          {/* Primary Journey Switcher */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className="inline-flex rounded-xl bg-[#E7DCCB] p-1"
              role="group"
              aria-label="Workspace mode"
            >
              <button
                type="button"
                onClick={() => {
                  if (purpose === "business") setPurpose("living");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  !isBusinessMode
                    ? "bg-[#FFFFFF] text-[#2B1C12] shadow-xs"
                    : "text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                <Compass size={15} className="text-[#7C4A28]" />
                Area Explorer
              </button>
              <button
                type="button"
                onClick={() => setPurpose("business")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isBusinessMode
                    ? "bg-[#FFFFFF] text-[#2B1C12] shadow-xs"
                    : "text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                <Store size={15} className="text-[#7C4A28]" />
                Business Intelligence
              </button>
            </div>

            {/* Sub-selector: Area lens OR Business Category */}
            {!isBusinessMode ? (
              <div className="inline-flex items-center rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-0.5">
                {(Object.keys(AREA_PURPOSES) as Array<keyof typeof AREA_PURPOSES>).map((key) => {
                  const Icon = AREA_PURPOSES[key].icon;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPurpose(key)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        purpose === key
                          ? "bg-[#3C2616] text-[#FAF7F2]"
                          : "text-[#6B5344] hover:text-[#2B1C12]"
                      }`}
                    >
                      <Icon size={13} />
                      {AREA_PURPOSES[key].label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <label htmlFor="category" className="sr-only">
                  Business category
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as BusinessCategory)}
                  className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-xs sm:text-sm font-medium text-[#2B1C12] focus:border-[#7C4A28] focus:outline-none"
                >
                  {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => (
                    <option key={value} value={value}>
                      {BUSINESS_CATEGORIES[value].label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Location Search */}
          <div className="relative flex-1 min-w-0">
            <form className="flex items-center gap-2" onSubmit={search}>
              <label className="sr-only" htmlFor="place">
                City, address, neighborhood, or landmark
              </label>
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-1.5 focus-within:border-[#7C4A28]">
                <Search size={15} className="text-[#6B5344] shrink-0" />
                <input
                  id="place"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a city, neighborhood, or landmark..."
                  className="w-full min-w-0 bg-transparent py-1 text-sm text-[#2B1C12] placeholder:text-[#6B5344]/75 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={locating}
                  title="Use my current location"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#7C4A28] hover:bg-[#F4EFE6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LocateFixed size={14} />
                  <span className="hidden sm:inline">{locating ? "Locating…" : "Near me"}</span>
                </button>
              </div>
              <button
                type="submit"
                disabled={searching}
                className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#2B1C12] hover:border-[#7C4A28] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {searching ? "Finding…" : "Find"}
              </button>
            </form>

            {hits.length > 0 ? (
              <ul className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] shadow-[0_14px_36px_rgba(43,28,18,0.14)] divide-y divide-[#E7DCCB] max-h-64 overflow-auto">
                {hits.map((hit) => (
                  <li key={`${hit.latitude}-${hit.longitude}-${hit.name}`}>
                    <button
                      type="button"
                      onClick={() => chooseHit(hit)}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#2B1C12] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      {hit.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Radius & Run CTA */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-0.5"
              role="radiogroup"
              aria-label="Analysis radius"
            >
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

            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                showOptions
                  ? "border-[#7C4A28] bg-[#E7DCCB] text-[#2B1C12]"
                  : "border-[#D2C2AD] bg-[#FFFFFF] text-[#2B1C12] hover:border-[#7C4A28]"
              }`}
            >
              <SlidersHorizontal size={14} className="text-[#7C4A28]" />
              Options
            </button>

            <button
              type="button"
              onClick={() => void analyze()}
              disabled={loading || !point}
              className="inline-flex items-center justify-center rounded-xl bg-[#7C4A28] px-5 py-2 text-sm font-semibold text-[#FAF7F2] whitespace-nowrap shadow-xs hover:bg-[#5F381D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? "Analyzing…" : isBusinessMode ? "Analyze market" : "Analyze area"}
            </button>
          </div>
        </div>

        {/* Expandable Options Drawer (Coordinates, Priorities, Map Layers) */}
        {showOptions ? (
          <div className="mx-auto max-w-[1440px] mt-3 pt-3 border-t border-[#D2C2AD] grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#2B1C12]">Enter exact coordinates</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="lat"
                  placeholder="Latitude"
                  value={manualLat}
                  onChange={(event) => setManualLat(event.target.value)}
                  inputMode="decimal"
                  className="rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#2B1C12]"
                />
                <input
                  id="lng"
                  placeholder="Longitude"
                  value={manualLng}
                  onChange={(event) => setManualLng(event.target.value)}
                  inputMode="decimal"
                  className="rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#2B1C12]"
                />
              </div>
              <button
                className="rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#7C4A28] hover:border-[#7C4A28] cursor-pointer"
                type="button"
                onClick={useManual}
              >
                Use these coordinates
              </button>
            </div>

            {purpose === "living" ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#2B1C12]">Emphasize living priorities</p>
                <div className="flex flex-wrap gap-3">
                  {LIVING_PRIORITIES.map((priority) => (
                    <label key={priority} className="inline-flex items-center gap-1.5 text-xs text-[#2B1C12] capitalize cursor-pointer">
                      <input
                        type="checkbox"
                        checked={priorities.includes(priority)}
                        onChange={() =>
                          setPriorities((current) =>
                            current.includes(priority)
                              ? current.filter((item) => item !== priority)
                              : [...current, priority],
                          )
                        }
                        className="accent-[#7C4A28]"
                      />
                      {priority}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#2B1C12]">Radius note</p>
                <p className="text-xs text-[#6B5344]">
                  Distances are measured as straight-line circles. When OpenRouteService is configured, driving estimates appear in the facilities and transit views.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#2B1C12] flex items-center gap-1.5">
                <Layers size={13} className="text-[#7C4A28]" /> Map facility layers
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 max-h-24 overflow-auto">
                {categories.map((item) => (
                  <label key={item} className="inline-flex items-center gap-1.5 text-xs text-[#2B1C12] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visible.includes(item)}
                      onChange={() => toggleCategory(item)}
                      className="accent-[#7C4A28]"
                    />
                    {FACILITY_LABELS[item as keyof typeof FACILITY_LABELS]}
                  </label>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {searchHint ? <p className="text-xs text-[#6B5344]" role="status">{searchHint}</p> : null}
          {searchError ? (
          <p className="mx-auto max-w-[1440px] mt-2 text-xs font-medium text-[#8F2F16]" role="status">
            {searchError}
          </p>
        ) : null}
      </div>

      {/* Main Map-First Split Canvas */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive Map Viewport */}
        <div
          className={`relative min-h-[340px] sm:min-h-[420px] lg:min-h-0 bg-[#E7DCCB] ${
            mapOnly ? "lg:col-span-12" : "lg:col-span-7"
          }`}
        >
          {/* Floating Selected Point Pill */}
          <div className="pointer-events-none absolute left-3 top-3 right-14 z-[450] flex flex-wrap items-center gap-2">
            <div className="pointer-events-auto rounded-xl border border-[#D2C2AD] bg-[#FAF7F2]/95 backdrop-blur-xs px-3.5 py-2 shadow-sm">
              <p className="text-xs font-semibold text-[#2B1C12] leading-tight">
                {point ? point.name : "Click the map or search a place"}
              </p>
              <p className="text-[11px] font-mono text-[#6B5344] tabular-nums mt-0.5">
                {point
                  ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)} · ${radius >= 1000 ? `${radius / 1000} km` : `${radius} m`} radius`
                  : "No coordinates locked yet"}
              </p>
            </div>
          </div>

          {/* Map Expand/Collapse Control */}
          <div className="absolute right-3 top-3 z-[450]">
            <button
              type="button"
              onClick={() => setMapOnly((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2]/95 backdrop-blur-xs px-3 py-2 text-xs font-semibold text-[#2B1C12] shadow-sm hover:bg-[#FFFFFF] cursor-pointer"
            >
              {mapOnly ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span className="hidden sm:inline">{mapOnly ? "Show results" : "Expand map"}</span>
            </button>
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

          {/* Floating Map Legend */}
          <div className="hidden sm:block absolute left-3 bottom-4 z-[450] max-w-[28rem] rounded-xl border border-[#D2C2AD] bg-[#FAF7F2]/95 backdrop-blur-xs px-3.5 py-2.5 shadow-sm">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#2B1C12]">
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#7C4A28]" /> Selected location
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Competitor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#0E7490]" /> Complementary
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#a08068]" /> Mapped facility
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#6B5344]">
              Mapped places from OpenStreetMap, not a demand heatmap.
            </p>
          </div>
        </div>

        {/* Right Spacious Results & Guidance Panel */}
        {!mapOnly ? (
          <section
            aria-label="Location intelligence results"
            className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#D2C2AD] bg-[#F4EFE6] lg:overflow-y-auto p-5 sm:p-7"
          >
            {status ? (
              <p
                className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
                  status.toLowerCase().includes("could not") || status.toLowerCase().includes("busy")
                    ? "border-[#E7C4B0] bg-[#F6E3D6] text-[#8F2F16]"
                    : "border-[#D2C2AD] bg-[#FAF7F2] text-[#2B1C12]"
                }`}
                role="status"
              >
                {status}
              </p>
            ) : null}

            {result ? (
              <AnalysisResults
                result={result}
                onSave={() => void save()}
                saveMessage={saveMessage}
                onRevise={() => {
                  document.getElementById("place")?.focus();
                }}
              />
            ) : (
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-6 space-y-3 shadow-[0_2px_10px_rgba(43,28,18,0.04)]">
                  <p className="text-xs font-semibold text-[#7C4A28]">
                    {isBusinessMode ? "Business Intelligence" : "Area Explorer"}
                  </p>
                  <h1 className="font-display text-2xl font-semibold text-[#2B1C12]">
                    {isBusinessMode
                      ? `Evaluate market potential for a ${BUSINESS_CATEGORIES[category].label.toLowerCase()}`
                      : "Inspect any neighborhood before you decide"}
                  </h1>
                  <p className="text-sm text-[#6B5344] leading-relaxed">
                    {point
                      ? `Pin placed at ${point.name}. Choose your radius above and click "${isBusinessMode ? "Analyze market" : "Analyze area"}" to retrieve live OpenStreetMap facilities, WorldPop residents, and Open-Meteo conditions.`
                      : "Search for a street or neighborhood in the bar above, click directly on the map to drop a pin, or start with a city below."}
                  </p>
                  {point ? (
                    <button
                      type="button"
                      onClick={() => void analyze()}
                      disabled={loading}
                      className="inline-flex items-center justify-center rounded-xl bg-[#7C4A28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] transition-colors cursor-pointer"
                    >
                      {loading ? "Analyzing…" : isBusinessMode ? "Run market analysis" : "Run area analysis"}
                    </button>
                  ) : (
                    <div className="pt-2 flex flex-wrap gap-2">
                      {QUICK_SPOTS.map((spot) => (
                        <button
                          key={spot.name}
                          type="button"
                          onClick={() => {
                            const next = { lat: spot.lat, lng: spot.lng, name: spot.name };
                            setPoint(next);
                            setFlyToken((v) => v + 1);
                            void analyze(next);
                          }}
                          className="rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#2B1C12] hover:border-[#7C4A28] cursor-pointer"
                        >
                          Try {spot.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#2B1C12]">
                    What your report will organize
                  </h2>
                  <ul className="space-y-2 text-xs text-[#6B5344]">
                    {isBusinessMode ? (
                      <>
                        <li>• Mapped competitors, density per km², and residents per competitor</li>
                        <li>• Complementary anchors such as hospitals, transit stops, or schools</li>
                        <li>• Expressed customer demand and recurring review themes</li>
                        <li>• User-input financial break-even calculator</li>
                      </>
                    ) : (
                      <>
                        <li>• Area overview with headline assessment and category breakdown</li>
                        <li>• Nearby healthcare, education, shopping, parks, and dining</li>
                        <li>• Public transit stops and driving estimates (when configured)</li>
                        <li>• Current weather, PM2.5 air quality, US AQI, and elevation</li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}

export type { Facility };
