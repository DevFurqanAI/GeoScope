"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

const MapCanvas = dynamic(() => import("@/components/map/MapCanvas"), {
  ssr: false,
  loading: () => <div className="map-pending">Loading the map…</div>,
});

export function MapPanel(props: ComponentProps<typeof MapCanvas>) {
  return <MapCanvas {...props} />;
}
