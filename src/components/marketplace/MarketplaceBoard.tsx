"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRight, MapPin, PlusCircle, Search, Star, Store } from "lucide-react";
import { BUSINESS_CATEGORIES, RADII, type BusinessCategory, type RadiusMeters } from "@/config/categories";
import type { Facility } from "@/types/analysis";

const MapPanel = dynamic(() => import("@/components/map/MapPanel").then((mod) => mod.MapPanel), {
  ssr: false,
  loading: () => <div className="map-pending">Loading marketplace map…</div>,
});

type Listing = {
  id: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  kind: "mapped" | "registered";
  verified: boolean;
  rating: number | null;
  reviewCount: number;
};

type DemandItem = {
  id: string;
  category: string;
  area_label: string;
  description: string;
  budget_min: number | null;
  budget_max: number | null;
  created_at: string;
};

export function MarketplaceBoard({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [point, setPoint] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [category, setCategory] = useState<BusinessCategory>("pharmacy");
  const [radius, setRadius] = useState<RadiusMeters>(2000);
  const [minRating, setMinRating] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [demandRows, setDemandRows] = useState<DemandItem[]>([]);
  const [demandStatus, setDemandStatus] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"listings" | "needs">("listings");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demand, setDemand] = useState({ area: "", description: "", budget: "" });
  const [demandNote, setDemandNote] = useState<string | null>(null);

  async function fetchDemand(target = point, cat = category, rad = radius) {
    const params = new URLSearchParams({ category: cat });
    if (target) {
      params.set("lat", String(target.lat));
      params.set("lng", String(target.lng));
      params.set("radius", String(rad));
    }
    try {
      const response = await fetch(`/api/demand?${params}`);
      const payload = await response.json();
      if (!response.ok) {
        setDemandRows([]);
        setDemandStatus(payload.error || null);
        return;
      }
      setDemandRows(payload.requests ?? []);
      setDemandStatus(null);
    } catch {
      setDemandRows([]);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDemand(null, category, radius);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function locate(event?: FormEvent) {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    setNote(null);
    const response = await fetch("/api/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const payload = await response.json();
    setBusy(false);
    const hit = payload.results?.[0];
    if (!response.ok || !hit) {
      setNote(payload.error || "No matching place was found.");
      return;
    }
    const next = { lat: hit.latitude, lng: hit.longitude, name: hit.name as string };
    setPoint(next);
    await load(next);
  }

  async function load(next = point) {
    if (!next) return;
    setBusy(true);
    const params = new URLSearchParams({
      latitude: String(next.lat),
      longitude: String(next.lng),
      radiusMeters: String(radius),
      category,
    });
    if (minRating) params.set("minRating", minRating);
    const [marketResponse] = await Promise.all([
      fetch(`/api/marketplace?${params}`),
      fetchDemand(next, category, radius),
    ]);
    const payload = await marketResponse.json();
    setBusy(false);
    if (!marketResponse.ok) {
      setNote(payload.error || "The marketplace search failed.");
      return;
    }
    setListings(payload.listings ?? []);
    setNote(
      payload.infrastructure === "error"
        ? "Mapped places could not be retrieved. Registered listings are still shown when Supabase is configured."
        : payload.registeredAvailable
          ? null
          : "Registered GeoScope businesses require Supabase configuration. Public OpenStreetMap places are still shown.",
    );
  }

  async function submitDemand(event: FormEvent) {
    event.preventDefault();
    setDemandNote(null);
    const response = await fetch("/api/demand", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        areaLabel: demand.area,
        description: demand.description,
        budgetMin: demand.budget ? Number(demand.budget) : null,
        budgetMax: null,
      }),
    });
    const payload = await response.json();
    if (response.status === 401) {
      router.push("/login?next=/marketplace");
      return;
    }
    setDemandNote(response.ok ? "Your local need was saved. Your account is not shown with it." : payload.error);
    if (response.ok) {
      setDemand({ area: "", description: "", budget: "" });
      void fetchDemand(point, category, radius);
    }
  }

  const facilities: Facility[] = listings.map((item) => ({
    id: item.id,
    name: item.name,
    category: "pharmacy",
    categoryLabel: item.category,
    latitude: item.latitude,
    longitude: item.longitude,
    distanceMeters: item.distanceMeters,
    source: "OpenStreetMap",
    sourceId: item.id,
    geometryType: "node",
    osmUrl: "https://www.openstreetmap.org",
    role: item.kind === "registered" ? "complement" : "competitor",
  }));

  return (
    <div className="flex flex-col bg-[#F4EFE6] lg:h-[calc(100dvh-64px)] lg:overflow-hidden">
      {/* Spacious Search & Filter Toolbar */}
      <div className="border-b border-[#D2C2AD] bg-[#FAF7F2] px-4 sm:px-6 py-3.5 shrink-0">
        <div className="mx-auto max-w-[1440px] flex flex-col xl:flex-row xl:items-center gap-3">
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div>
              <h1 className="font-display text-xl font-semibold text-[#2B1C12]">Commercial Marketplace</h1>
              <p className="text-xs text-[#6B5344]">Registered businesses, public listings &amp; customer needs</p>
            </div>
            <Link
              href="/marketplace/register"
              className="xl:hidden inline-flex items-center gap-1.5 rounded-xl bg-[#3C2616] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] whitespace-nowrap"
            >
              <PlusCircle size={14} /> Register business
            </Link>
          </div>

          <form className="flex flex-1 items-center gap-2 min-w-0" onSubmit={(event) => void locate(event)}>
            <label htmlFor="market-q" className="sr-only">
              City, neighborhood, or landmark
            </label>
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-1.5 focus-within:border-[#7C4A28]">
              <Search size={15} className="text-[#6B5344] shrink-0" />
              <input
                id="market-q"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search DHA Lahore, Clifton Karachi, F-6 Islamabad..."
                className="w-full min-w-0 bg-transparent py-1 text-sm text-[#2B1C12] placeholder:text-[#6B5344]/75 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#7C4A28] px-4 py-2 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="market-category" className="sr-only">Category</label>
            <select
              id="market-category"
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

            <div className="inline-flex items-center rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-0.5" role="radiogroup" aria-label="Search radius">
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

            <label htmlFor="min-rating" className="sr-only">Minimum rating</label>
            <select
              id="min-rating"
              value={minRating}
              onChange={(event) => setMinRating(event.target.value)}
              className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#2B1C12] focus:border-[#7C4A28] focus:outline-none"
            >
              <option value="">Any rating</option>
              <option value="3">3+ stars (registered)</option>
              <option value="4">4+ stars (registered)</option>
            </select>

            <button
              type="button"
              disabled={!point || busy}
              onClick={() => void load()}
              className="rounded-xl border border-[#7C4A28] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#7C4A28] hover:bg-[#E7DCCB] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {busy ? "Updating…" : "Update area"}
            </button>

            <Link
              href="/marketplace/register"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-xl bg-[#3C2616] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#2B1C12] whitespace-nowrap"
            >
              <PlusCircle size={14} /> Register business
            </Link>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Listings & Customer Requirements Panel */}
        <section className="lg:col-span-6 lg:overflow-y-auto p-5 sm:p-7 space-y-5 order-2 lg:order-1">
          <div className="flex items-center justify-between gap-4 border-b border-[#D2C2AD]">
            <div className="flex items-center gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "listings"}
                onClick={() => setActiveTab("listings")}
                className={`px-3 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === "listings"
                    ? "border-[#7C4A28] text-[#2B1C12]"
                    : "border-transparent text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                Businesses &amp; places ({listings.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "needs"}
                onClick={() => setActiveTab("needs")}
                className={`px-3 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === "needs"
                    ? "border-[#7C4A28] text-[#2B1C12]"
                    : "border-transparent text-[#6B5344] hover:text-[#2B1C12]"
                }`}
              >
                Customer needs ({demandRows.length})
              </button>
            </div>
            {point ? (
              <span className="text-xs text-[#6B5344] truncate max-w-[14rem]">{point.name}</span>
            ) : null}
          </div>

          {note ? (
            <p className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-4 py-3 text-sm text-[#2B1C12]" role="status">
              {note}
            </p>
          ) : null}

          {activeTab === "listings" ? (
            listings.length === 0 ? (
              <div className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-6 space-y-2">
                <Store size={20} className="text-[#7C4A28]" />
                <h2 className="font-display text-lg font-semibold text-[#2B1C12]">
                  {point ? "No matching places found in this radius" : "Search a neighborhood or click the map"}
                </h2>
                <p className="text-sm text-[#6B5344]">
                  {point
                    ? "Try expanding the radius or switching the business category above."
                    : "Pick a location to discover registered GeoScope businesses alongside publicly mapped places."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {listings.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_1px_4px_rgba(43,28,18,0.04)]"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-base font-semibold text-[#2B1C12]">{item.name}</strong>
                        {item.verified ? (
                          <span className="text-xs font-semibold text-[#2F5E3C]">· Verified</span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[#6B5344] tabular-nums">
                        {item.kind === "registered" ? "Registered GeoScope business" : "Publicly mapped place (OpenStreetMap)"}
                        {" · "}
                        {item.distanceMeters < 1000
                          ? `${Math.round(item.distanceMeters)} m`
                          : `${(item.distanceMeters / 1000).toFixed(1)} km`}
                        {item.kind === "registered" && item.reviewCount > 0 ? (
                          <span className="inline-flex items-center gap-1 ml-1 text-[#2B1C12] font-medium">
                            · <Star size={11} className="text-[#7C4A28]" /> {item.rating} ({item.reviewCount})
                          </span>
                        ) : null}
                      </p>
                    </div>
                    {item.kind === "registered" ? (
                      <Link
                        href={`/marketplace/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#7C4A28] hover:border-[#7C4A28] whitespace-nowrap shrink-0"
                      >
                        Open profile <ArrowUpRight size={13} />
                      </Link>
                    ) : (
                      <span className="text-xs text-[#6B5344] shrink-0">Public map record</span>
                    )}
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#2B1C12]">
                  Expressed local requirements
                </h2>
                {demandStatus ? (
                  <p className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-4 text-sm text-[#6B5344]">
                    {demandStatus}
                  </p>
                ) : demandRows.length === 0 ? (
                  <p className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-4 text-sm text-[#6B5344]">
                    No local demand requests have been submitted for this category and area yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {demandRows.map((row) => (
                      <li key={row.id} className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-4 space-y-1">
                        <p className="text-sm font-medium text-[#2B1C12]">{row.description}</p>
                        <p className="text-xs text-[#6B5344] tabular-nums">
                          {row.area_label} · {row.category}
                          {row.budget_min != null ? ` · Indicative budget from ${row.budget_min.toLocaleString()}` : ""}
                          {" · "}
                          {new Date(row.created_at).toLocaleDateString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form
                className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 space-y-3.5"
                onSubmit={(event) => void submitDemand(event)}
              >
                <div>
                  <h3 className="text-base font-semibold text-[#2B1C12]">Report a local need</h3>
                  <p className="text-xs text-[#6B5344]">
                    Describe a product or service missing in your neighborhood. Your account name is never displayed publicly.
                  </p>
                </div>
                <div>
                  <label htmlFor="need-area" className="block text-xs font-semibold text-[#2B1C12] mb-1">
                    Approximate area
                  </label>
                  <input
                    id="need-area"
                    required
                    value={demand.area}
                    onChange={(event) => setDemand({ ...demand, area: event.target.value })}
                    placeholder="e.g. D Block, Gulberg Lahore"
                    className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] focus:border-[#7C4A28] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="need-body" className="block text-xs font-semibold text-[#2B1C12] mb-1">
                    What is missing or needed
                  </label>
                  <textarea
                    id="need-body"
                    required
                    value={demand.description}
                    onChange={(event) => setDemand({ ...demand, description: event.target.value })}
                    rows={3}
                    placeholder="Describe the service, opening hours, or product gap..."
                    className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] focus:border-[#7C4A28] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="need-budget" className="block text-xs font-semibold text-[#2B1C12] mb-1">
                    Optional expected spend / budget
                  </label>
                  <input
                    id="need-budget"
                    inputMode="numeric"
                    value={demand.budget}
                    onChange={(event) => setDemand({ ...demand, budget: event.target.value })}
                    className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm text-[#2B1C12] focus:border-[#7C4A28] focus:outline-none"
                  />
                </div>
                <button
                  className="inline-flex items-center justify-center rounded-xl bg-[#7C4A28] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] cursor-pointer"
                  type="submit"
                >
                  Submit local need
                </button>
                {demandNote ? (
                  <p className="status" role="status">
                    {demandNote}
                  </p>
                ) : null}
              </form>
            </div>
          )}
        </section>

        {/* Map Canvas */}
        <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-0 bg-[#E7DCCB] border-b lg:border-b-0 lg:border-l border-[#D2C2AD] order-1 lg:order-2">
          <div className="pointer-events-none absolute left-3 top-3 z-[450]">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2]/95 px-3 py-2 text-xs text-[#2B1C12] shadow-sm">
              <MapPin size={14} className="text-[#7C4A28]" />
              <span>{point ? `${point.name} · Click map to move center` : "Click anywhere on the map to set search center"}</span>
            </div>
          </div>

          <MapPanel
            center={point ? [point.lat, point.lng] : [31.5204, 74.3587]}
            zoom={point ? 13 : 11}
            marker={point ? { lat: point.lat, lng: point.lng } : null}
            radiusMeters={point ? radius : undefined}
            facilities={facilities}
            tileUrl={tileUrl}
            attribution={attribution}
            onSelect={(lat, lng) => {
              const next = { lat, lng, name: "Selected map location" };
              setPoint(next);
              void load(next);
            }}
          />

          <div className="hidden sm:flex absolute left-3 bottom-4 z-[450] items-center gap-4 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2]/95 px-3.5 py-2 text-xs text-[#2B1C12] shadow-sm">
            <span className="inline-flex items-center gap-1.5">
              <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#0E7490]" /> Registered business
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Publicly mapped place
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
