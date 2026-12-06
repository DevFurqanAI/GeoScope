"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, GitCompare, MapPinned, Store } from "lucide-react";

const Preview = dynamic(() => import("@/components/map/MapCanvas"), {
  ssr: false,
  loading: () => <div className="map-pending">Loading interactive map…</div>,
});

export function ProductFrame({ tileUrl, attribution }: { tileUrl: string; attribution: string }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#D2C2AD] bg-[#FAF7F2] shadow-[0_4px_18px_rgba(43,28,18,0.06)] flex flex-col">
        <div className="h-[340px] sm:h-[400px] w-full relative">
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
        <div className="border-t border-[#D2C2AD] bg-[#FAF7F2] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5344]">
          <span>Sample viewport: 2 km straight-line radius centered on Islamabad (33.6844, 73.0479)</span>
          <Link
            href="/explore?lat=33.6844&lng=73.0479&name=Islamabad&radius=2000&autostart=1"
            className="font-semibold text-[#7C4A28] hover:underline whitespace-nowrap"
          >
            Run live analysis here
          </Link>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-4">
        <Link
          href="/explore"
          className="group flex flex-1 items-start gap-4 rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 transition-colors hover:bg-[#FFFFFF] hover:border-[#7C4A28]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7DCCB] text-[#7C4A28]">
            <MapPinned size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-base font-semibold text-[#2B1C12] group-hover:text-[#7C4A28] transition-colors">
                Area Explorer
              </strong>
              <ArrowUpRight size={16} className="text-[#6B5344] group-hover:text-[#7C4A28] shrink-0" />
            </div>
            <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
              Pin any address or neighborhood and inspect nearby healthcare, schools, transit stops, weather, and elevation.
            </p>
          </div>
        </Link>

        <Link
          href="/explore?purpose=business&category=pharmacy"
          className="group flex flex-1 items-start gap-4 rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 transition-colors hover:bg-[#FFFFFF] hover:border-[#7C4A28]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7DCCB] text-[#7C4A28]">
            <Store size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-base font-semibold text-[#2B1C12] group-hover:text-[#7C4A28] transition-colors">
                Business Intelligence
              </strong>
              <ArrowUpRight size={16} className="text-[#6B5344] group-hover:text-[#7C4A28] shrink-0" />
            </div>
            <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
              Choose a business category to map competitors, complementary foot-traffic anchors, modeled residents, and local demand.
            </p>
          </div>
        </Link>

        <Link
          href="/compare"
          className="group flex flex-1 items-start gap-4 rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 transition-colors hover:bg-[#FFFFFF] hover:border-[#7C4A28]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7DCCB] text-[#7C4A28]">
            <GitCompare size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-base font-semibold text-[#2B1C12] group-hover:text-[#7C4A28] transition-colors">
                Side-by-Side Comparison
              </strong>
              <ArrowUpRight size={16} className="text-[#6B5344] group-hover:text-[#7C4A28] shrink-0" />
            </div>
            <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
              Run the exact same radius and criteria across two candidate locations to compare trade-offs clearly.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
