"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { GitCompare, MapPinned, Store } from "lucide-react";

const Preview = dynamic(() => import("@/components/map/MapCanvas"), {
  ssr: false,
  loading: () => <div className="map-pending">Loading the map…</div>,
});

export function ProductFrame({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  return (
    <div className="showcase">
      <div className="showcase-map">
        <Preview
          center={[33.6844, 73.0479]}
          zoom={12}
          marker={{ lat: 33.6844, lng: 73.0479 }}
          radiusMeters={2000}
          tileUrl={tileUrl}
          attribution={attribution}
          draggable={false}
        />
      </div>
      <div className="showcase-list">
        <Link href="/explore">
          <MapPinned size={18} />
          <span>
            <strong>Location analysis</strong>
            <em>Search a place, set a radius, and read what is mapped around it.</em>
          </span>
        </Link>
        <Link href="/explore?purpose=business&category=pharmacy">
          <Store size={18} />
          <span>
            <strong>Competitor intelligence</strong>
            <em>Choose a business category and see mapped competitors and complements.</em>
          </span>
        </Link>
        <Link href="/compare">
          <GitCompare size={18} />
          <span>
            <strong>Location comparison</strong>
            <em>Run the same purpose and radius on two places and read the differences.</em>
          </span>
        </Link>
      </div>
    </div>
  );
}
