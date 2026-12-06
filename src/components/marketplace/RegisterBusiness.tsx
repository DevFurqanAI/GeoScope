"use client";

import dynamic from "next/dynamic";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/config/categories";

const MapPanel = dynamic(() => import("@/components/map/MapPanel").then((mod) => mod.MapPanel), { ssr: false });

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
    <main className="page prose">
      <h1>Register a business</h1>
      <p>Use the account you already have. The listing is not marked verified.</p>
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <label htmlFor="biz-name">Business name</label>
        <input id="biz-name" required value={form.name} onChange={(event) => set("name", event.target.value)} />
        <label htmlFor="biz-category">Category</label>
        <select id="biz-category" value={form.category} onChange={(event) => set("category", event.target.value as BusinessCategory)}>
          {(Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[]).map((value) => <option key={value} value={value}>{BUSINESS_CATEGORIES[value].label}</option>)}
        </select>
        <label htmlFor="biz-about">Description</label>
        <textarea id="biz-about" value={form.description} onChange={(event) => set("description", event.target.value)} rows={4} />
        <label htmlFor="biz-address">Address</label>
        <input id="biz-address" value={form.address} onChange={(event) => set("address", event.target.value)} />
        <label htmlFor="biz-area">Area to place on the map</label>
        <input id="biz-area" value={form.area} onChange={(event) => set("area", event.target.value)} placeholder="Street and neighborhood" />
        <button className="btn secondary" type="button" onClick={() => void placeArea()}>Find this area</button>
        <div className="register-map">
          <MapPanel
            center={point ? [point.lat, point.lng] : [31.5204, 74.3587]}
            zoom={point ? 15 : 11}
            marker={point}
            tileUrl={tileUrl}
            attribution={attribution}
            onSelect={(lat, lng) => setPoint({ lat, lng })}
          />
        </div>
        <p className="muted">{point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : "Search an area or click the map."}</p>
        <label htmlFor="biz-phone">Phone</label>
        <input id="biz-phone" value={form.phone} onChange={(event) => set("phone", event.target.value)} />
        <label htmlFor="biz-email">Public email</label>
        <input id="biz-email" value={form.publicEmail} onChange={(event) => set("publicEmail", event.target.value)} />
        <label htmlFor="biz-hours">Opening hours</label>
        <input id="biz-hours" value={form.hours} onChange={(event) => set("hours", event.target.value)} />
        <label htmlFor="biz-offer">Products or services</label>
        <textarea id="biz-offer" value={form.offerings} onChange={(event) => set("offerings", event.target.value)} rows={3} />
        <label htmlFor="biz-photo">Photograph URL, optional</label>
        <input id="biz-photo" value={form.photoUrl} onChange={(event) => set("photoUrl", event.target.value)} placeholder="https://" />
        <button className="btn" type="submit">Publish listing</button>
        {note ? <p className="status" role="status">{note}</p> : null}
      </form>
    </main>
  );
}
