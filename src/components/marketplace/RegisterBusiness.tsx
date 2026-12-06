"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/config/categories";

const MapPanel = dynamic(() => import("@/components/map/MapPanel").then((mod) => mod.MapPanel), {
  ssr: false,
  loading: () => <div className="map-pending">Loading map…</div>,
});

export function RegisterBusiness({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    category: "pharmacy" as BusinessCategory,
    description: "",
    address: "",
    phone: "",
    publicEmail: "",
    hours: "",
    offerings: "",
    area: "",
    photoUrl: "",
  });
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function placeArea() {
    setNote("Locating the address…");
    const located = await fetch("/api/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: form.area || form.address }),
    });
    const place = await located.json();
    const hit = place.results?.[0];
    if (!located.ok || !hit) {
      setNote(place.error || "The address could not be located. Try a neighborhood and street, or click the map.");
      return;
    }
    setPoint({ lat: hit.latitude, lng: hit.longitude });
    setNote("The pin is on the map. Move it if the entrance is elsewhere, then publish.");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!point) {
      setNote("Place the business on the map before publishing.");
      return;
    }
    const response = await fetch("/api/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        category: form.category,
        description: form.description,
        address: form.address,
        phone: form.phone,
        publicEmail: form.publicEmail,
        hours: form.hours,
        offerings: form.offerings,
        latitude: point.lat,
        longitude: point.lng,
        photoUrls: form.photoUrl ? [form.photoUrl] : [],
      }),
    });
    const payload = await response.json();
    if (response.status === 401) {
      router.push("/login?next=/marketplace/register");
      return;
    }
    if (!response.ok) {
      setNote(payload.error || "The business could not be saved.");
      return;
    }
    router.push(`/marketplace/${payload.id}`);
  }

  return (
    <main className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C4A28] hover:underline">
        <ArrowLeft size={15} /> Back to marketplace
      </Link>

      <header className="max-w-2xl space-y-2">
        <h1 className="font-display text-3xl font-semibold text-[#2B1C12]">Register a business</h1>
        <p className="text-sm text-[#6B5344]">
          Publish your storefront in the GeoScope directory using your signed-in account. Listings appear as registered businesses.
        </p>
      </header>

      <form className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" onSubmit={(event) => void submit(event)}>
        <div className="lg:col-span-6 rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-6 space-y-4">
          <div>
            <label htmlFor="biz-name" className="block text-xs font-semibold text-[#2B1C12] mb-1">Business name</label>
            <input
              id="biz-name"
              required
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="biz-category" className="block text-xs font-semibold text-[#2B1C12] mb-1">Category</label>
            <select
              id="biz-category"
              value={form.category}
              onChange={(event) => set("category", event.target.value as BusinessCategory)}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm"
            >
              {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => (
                <option key={value} value={value}>{BUSINESS_CATEGORIES[value].label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="biz-about" className="block text-xs font-semibold text-[#2B1C12] mb-1">Description</label>
            <textarea
              id="biz-about"
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="biz-phone" className="block text-xs font-semibold text-[#2B1C12] mb-1">Phone</label>
              <input id="biz-phone" value={form.phone} onChange={(event) => set("phone", event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="biz-email" className="block text-xs font-semibold text-[#2B1C12] mb-1">Public email</label>
              <input id="biz-email" value={form.publicEmail} onChange={(event) => set("publicEmail", event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="biz-hours" className="block text-xs font-semibold text-[#2B1C12] mb-1">Opening hours</label>
            <input id="biz-hours" value={form.hours} onChange={(event) => set("hours", event.target.value)} placeholder="e.g. Mon–Sat 9:00 AM – 10:00 PM" className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="biz-offer" className="block text-xs font-semibold text-[#2B1C12] mb-1">Products or services</label>
            <textarea id="biz-offer" value={form.offerings} onChange={(event) => set("offerings", event.target.value)} rows={2} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="biz-photo" className="block text-xs font-semibold text-[#2B1C12] mb-1">Photograph URL (optional)</label>
            <input id="biz-photo" value={form.photoUrl} onChange={(event) => set("photoUrl", event.target.value)} placeholder="https://" className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#2B1C12]">Pin storefront location</h2>
          <div>
            <label htmlFor="biz-address" className="block text-xs font-semibold text-[#2B1C12] mb-1">Street address</label>
            <input id="biz-address" value={form.address} onChange={(event) => set("address", event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="biz-area" className="block text-xs font-semibold text-[#2B1C12] mb-1">Search area to center the map</label>
            <div className="flex gap-2">
              <input id="biz-area" value={form.area} onChange={(event) => set("area", event.target.value)} placeholder="Street and neighborhood" className="flex-1 rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
              <button className="btn secondary" type="button" onClick={() => void placeArea()}>Find area</button>
            </div>
          </div>

          <div className="h-[320px] rounded-xl overflow-hidden border border-[#D2C2AD] bg-[#E7DCCB]">
            <MapPanel
              center={point ? [point.lat, point.lng] : [31.5204, 74.3587]}
              zoom={point ? 15 : 11}
              marker={point}
              tileUrl={tileUrl}
              attribution={attribution}
              onSelect={(lat, lng) => setPoint({ lat, lng })}
            />
          </div>

          <p className="flex items-center gap-1.5 text-xs font-mono text-[#6B5344] tabular-nums">
            <MapPin size={13} className="text-[#7C4A28]" />
            {point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : "Search an area or click directly on the map."}
          </p>

          <button className="btn block" type="submit">Publish listing</button>
          {note ? <p className="status" role="status">{note}</p> : null}
        </div>
      </form>
    </main>
  );
}
