"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { BUSINESS_CATEGORIES, RADII, type BusinessCategory, type RadiusMeters } from "@/config/categories";
import type { Facility } from "@/types/analysis";

const MapPanel = dynamic(() => import("@/components/map/MapPanel").then((mod) => mod.MapPanel), { ssr: false });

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

export function MarketplaceBoard({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  const [query, setQuery] = useState("");
  const [point, setPoint] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [category, setCategory] = useState<BusinessCategory>("pharmacy");
  const [radius, setRadius] = useState<RadiusMeters>(2000);
  const [minRating, setMinRating] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demand, setDemand] = useState({ area: "", description: "", budget: "" });
  const [demandNote, setDemandNote] = useState<string | null>(null);

  async function locate(event?: FormEvent) {
    event?.preventDefault();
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
    const response = await fetch(`/api/marketplace?${params}`);
    const payload = await response.json();
    setBusy(false);
    if (!response.ok) {
      setNote(payload.error || "The marketplace search failed.");
      return;
    }
    setListings(payload.listings ?? []);
    setNote(payload.infrastructure === "error"
      ? "Mapped places could not be retrieved. Registered listings are still shown when Supabase is configured."
      : payload.registeredAvailable
        ? null
        : "Registered GeoScope businesses need Supabase. Mapped OpenStreetMap places can still be listed.");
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
      window.location.href = "/login?next=/marketplace";
      return;
    }
    setDemandNote(response.ok ? "The request was saved. Your account is not shown with it." : payload.error);
    if (response.ok) setDemand({ area: "", description: "", budget: "" });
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
    <div className="market">
      <aside className="panel">
        <div className="panel-body">
          <h1>Find a business</h1>
          <form className="stack" onSubmit={(event) => void locate(event)}>
            <label htmlFor="market-q">City, neighborhood, or landmark</label>
            <div className="search-row">
              <input id="market-q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="DHA Lahore, a sector, a city" />
              <button className="btn" type="submit" disabled={busy}>Search</button>
            </div>
          </form>
          <label htmlFor="market-category">Category</label>
          <select id="market-category" value={category} onChange={(event) => setCategory(event.target.value as BusinessCategory)}>
            {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => (
              <option key={value} value={value}>{BUSINESS_CATEGORIES[value].label}</option>
            ))}
          </select>
          <div className="choices segment" role="radiogroup" aria-label="Search radius">
            {RADII.map((value) => (
              <label key={value}>
                <input type="radio" name="market-radius" checked={radius === value} onChange={() => setRadius(value)} />
                {value >= 1000 ? `${value / 1000} km` : `${value} m`}
              </label>
            ))}
          </div>
          <label htmlFor="min-rating">Minimum rating for registered businesses</label>
          <select id="min-rating" value={minRating} onChange={(event) => setMinRating(event.target.value)}>
            <option value="">Any, including unrated mapped places</option>
            <option value="3">3 and above</option>
            <option value="4">4 and above</option>
          </select>
          <button className="btn block" type="button" disabled={!point || busy} onClick={() => void load()}>{busy ? "Searching…" : "Update this area"}</button>
          {note ? <p className="status" role="status">{note}</p> : null}
          <ul className="facility-list">
            {listings.map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong>
                <div className="muted">
                  {item.kind === "registered" ? "Registered GeoScope business" : "Publicly mapped business"}
                  {item.verified ? " · Verified" : ""}
                  {" · "}
                  {item.distanceMeters < 1000 ? `${Math.round(item.distanceMeters)} m` : `${(item.distanceMeters / 1000).toFixed(1)} km`}
                  {item.kind === "registered" && item.reviewCount > 0 ? ` · ${item.rating} from ${item.reviewCount} reviews` : ""}
                </div>
                {item.kind === "registered" ? <Link href={`/marketplace/${item.id}`}>Open profile</Link> : <span className="muted">No rating or contact is attached to a mapped place.</span>}
              </li>
            ))}
          </ul>
          <p><Link href="/marketplace/register">Register a business</Link></p>
          <form className="stack" onSubmit={(event) => void submitDemand(event)}>
            <h2>Report a local need</h2>
            <label htmlFor="need-area">Approximate area</label>
            <input id="need-area" value={demand.area} onChange={(event) => setDemand({ ...demand, area: event.target.value })} placeholder="D Block, a neighborhood" />
            <label htmlFor="need-body">What is missing</label>
            <textarea id="need-body" value={demand.description} onChange={(event) => setDemand({ ...demand, description: event.target.value })} rows={3} />
            <label htmlFor="need-budget">Optional budget</label>
            <input id="need-budget" inputMode="numeric" value={demand.budget} onChange={(event) => setDemand({ ...demand, budget: event.target.value })} />
            <button className="btn secondary" type="submit">Submit this need</button>
            {demandNote ? <p className="status" role="status">{demandNote}</p> : null}
          </form>
        </div>
      </aside>
      <div className="explorer-map">
        <MapPanel
          center={point ? [point.lat, point.lng] : [31.5204, 74.3587]}
          zoom={point ? 13 : 11}
          marker={point ? { lat: point.lat, lng: point.lng } : null}
          radiusMeters={point ? radius : undefined}
          facilities={facilities}
          tileUrl={tileUrl}
          attribution={attribution}
          onSelect={(lat, lng) => setPoint({ lat, lng, name: "Selected map location" })}
        />
        <div className="map-key">
          <div className="legend">
            <span><i className="swatch" style={{ background: "#0E7490" }} /> Registered business</span>
            <span><i className="swatch" style={{ background: "#D97706" }} /> Publicly mapped place</span>
          </div>
        </div>
      </div>
    </div>
  );
}
