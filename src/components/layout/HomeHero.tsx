"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const Preview = dynamic(() => import("@/components/map/MapCanvas"), {
  ssr: false,
  loading: () => <div className="map-pending">Loading the map…</div>,
});

const EXAMPLES = [
  { name: "Lahore", lat: 31.5204, lng: 74.3587 },
  { name: "Karachi", lat: 24.8607, lng: 67.0011 },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479 },
];

export function HomeHero({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>The right location changes everything.</h1>
        <p className="lede">Discover where to live, invest and grow your business using real geographical and market intelligence.</p>
        <form className="search-form" onSubmit={submit}>
          <label htmlFor="hero-place">Search a city, address, neighborhood, or landmark</label>
          <div className="search-row">
            <input id="hero-place" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="F-6 Islamabad, Mall Road, a landmark" />
            <button className="btn" type="submit">Search</button>
          </div>
        </form>
        <div className="hero-actions">
          <Link className="btn" href="/explore">Explore a location</Link>
          <Link className="btn secondary" href="/compare">Compare locations</Link>
        </div>
        <div className="examples">
          {EXAMPLES.map((example) => (
            <button
              key={example.name}
              type="button"
              onClick={() => router.push(`/explore?lat=${example.lat}&lng=${example.lng}&name=${encodeURIComponent(example.name)}&autostart=1`)}
            >
              {example.name}
            </button>
          ))}
        </div>
      </div>
      <div className="hero-preview">
        <Preview
          center={[31.5204, 74.3587]}
          zoom={13}
          marker={{ lat: 31.5204, lng: 74.3587 }}
          radiusMeters={1000}
          tileUrl={tileUrl}
          attribution={attribution}
          draggable={false}
        />
        <p className="preview-caption">A 1 km straight-line area around a point in Lahore. Analysis starts when you choose a location.</p>
      </div>
    </section>
  );
}
