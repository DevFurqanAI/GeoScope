"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Facility } from "@/types/analysis";
import { formatDistance } from "@/lib/analytics/spatial";

type Props = {
  center: [number, number];
  zoom?: number;
  marker: { lat: number; lng: number } | null;
  radiusMeters?: number;
  facilities?: Facility[];
  visibleCategories?: string[];
  flyToken?: number;
  tileUrl: string;
  attribution: string;
  onSelect?: (lat: number, lng: number) => void;
  draggable?: boolean;
};

const pin = (color: string) =>
  L.divIcon({
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<span style="display:block;width:14px;height:14px;border-radius:99px;background:${color};border:2px solid #fff;box-shadow:0 1px 3px rgba(16,24,40,.28)"></span>`,
  });

const originIcon = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: `<span style="display:block;width:16px;height:16px;border-radius:99px;background:#7c4a28;border:3px solid #fff;box-shadow:0 0 0 1px #7c4a28"></span>`,
});

function roleColor(role: Facility["role"]) {
  if (role === "competitor") return "#D97706";
  if (role === "complement") return "#0E7490";
  return "#a08068";
}

function FitMap() {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 80);
    return () => window.clearTimeout(timer);
  }, [map]);
  return null;
}

function FlyTo({ center: [lat, lng], token, radius }: { center: [number, number]; token: number; radius?: number }) {
  const map = useMap();
  useEffect(() => {
    if (token <= 0 && !radius) return;
    if (radius) {
      map.flyToBounds(L.latLng(lat, lng).toBounds(radius * 2), { padding: [20, 20], maxZoom: 17, duration: 0.6 });
    } else {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
    }
  }, [token, lat, lng, radius, map]);
  return null;
}

function ClickCatcher({ onSelect }: { onSelect?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onSelect?.(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function MapCanvas({
  center,
  zoom = 12,
  marker,
  radiusMeters,
  facilities = [],
  visibleCategories,
  flyToken = 0,
  tileUrl,
  attribution,
  onSelect,
  draggable = true,
}: Props) {
  const shown = facilities.filter((facility) => !visibleCategories || visibleCategories.includes(facility.category));
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom className="map-frame" aria-label="Interactive map">
      <TileLayer attribution={attribution} url={tileUrl} />
      <FitMap />
      <FlyTo center={marker ? [marker.lat, marker.lng] : center} token={flyToken} radius={marker ? radiusMeters : undefined} />
      <ClickCatcher onSelect={onSelect} />
      {marker && radiusMeters ? (
        <Circle
          center={[marker.lat, marker.lng]}
          radius={radiusMeters}
          pathOptions={{ color: "#7c4a28", weight: 1.5, fillColor: "#7c4a28", fillOpacity: 0.08 }}
        />
      ) : null}
      {marker ? (
        <Marker
          position={[marker.lat, marker.lng]}
          icon={originIcon}
          draggable={draggable}
          eventHandlers={{
            dragend: (event) => {
              const next = event.target.getLatLng();
              onSelect?.(next.lat, next.lng);
            },
          }}
        >
          <Popup>Selected location. Distances are straight-line unless a route estimate is shown.</Popup>
        </Marker>
      ) : null}
      {shown.map((facility) => (
        <Marker key={facility.id} position={[facility.latitude, facility.longitude]} icon={pin(roleColor(facility.role))}>
          <Popup>
            <strong>{facility.name ?? "Unnamed mapped place"}</strong>
            <br />
            {facility.categoryLabel}
            <br />
            {formatDistance(facility.distanceMeters)} straight-line
            <br />
            Source: OpenStreetMap
            <br />
            <a href={facility.osmUrl} target="_blank" rel="noreferrer">View the mapped feature</a>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
