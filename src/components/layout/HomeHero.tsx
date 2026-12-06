"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, Compass, MapPin, Search, Store } from "lucide-react";
import heroAerialImg from "@/assets/images/hero_aerial_neighborhood_1796541545544.jpg";

const EXAMPLES = [
  { name: "Lahore", detail: "Gulberg & Mall Road", lat: 31.5204, lng: 74.3587 },
  { name: "Karachi", detail: "Clifton & Saddar", lat: 24.8607, lng: 67.0011 },
  { name: "Islamabad", detail: "F-6 & Blue Area", lat: 33.6844, lng: 73.0479 },
];

export function HomeHero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [imgError, setImgError] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <section className="relative overflow-hidden bg-[#F4EFE6] border-b border-[#D2C2AD]/70">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#7C4A28] tracking-normal mb-3">
              Neighborhood &amp; Commercial Location Intelligence
            </p>
            <h1 className="font-display text-[2.4rem] sm:text-[3rem] lg:text-[3.45rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#2B1C12] max-w-[14ch]">
              The right location changes everything.
            </h1>
            <p className="mt-4 text-base sm:text-[1.08rem] leading-relaxed text-[#6B5344] max-w-[46ch]">
              Understand a neighborhood before you sign a lease, buy property, or open a storefront—using real geographical mapping, population grids, and local demand.
            </p>

            <form className="mt-7" onSubmit={submit}>
              <label htmlFor="hero-place" className="sr-only">
                Search a city, address, neighborhood, or landmark
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-[#FFFFFF] p-2 border border-[#D2C2AD] shadow-[0_10px_30px_rgba(43,28,18,0.07)] focus-within:border-[#7C4A28] transition-colors">
                <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5 min-w-0">
                  <MapPin size={18} className="text-[#7C4A28] shrink-0" />
                  <input
                    id="hero-place"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search a neighborhood, street, or city..."
                    className="w-full min-w-0 bg-transparent text-[0.98rem] text-[#2B1C12] placeholder:text-[#6B5344]/75 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C4A28] px-5 py-3 text-sm font-semibold text-[#FAF7F2] whitespace-nowrap shrink-0 transition-colors hover:bg-[#5F381D] cursor-pointer"
                >
                  <Search size={16} />
                  Search area
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#6B5344]">
              <span>Try an example:</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example.name}
                  type="button"
                  onClick={() =>
                    router.push(
                      `/explore?lat=${example.lat}&lng=${example.lng}&name=${encodeURIComponent(example.name)}&autostart=1`,
                    )
                  }
                  className="font-medium text-[#2B1C12] underline decoration-[#D2C2AD] underline-offset-4 hover:text-[#7C4A28] hover:decoration-[#7C4A28] transition-colors cursor-pointer"
                >
                  {example.name}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
              <Link
                href="/explore?purpose=living"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3C2616] px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] whitespace-nowrap shrink-0 shadow-xs transition-colors hover:bg-[#2B1C12]"
              >
                <Compass size={17} />
                Explore an area
                <ArrowRight size={15} />
              </Link>
              <Link
                href="/explore?purpose=business&category=pharmacy"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#7C4A28]/35 bg-[#FAF7F2] px-6 py-3.5 text-sm font-semibold text-[#2B1C12] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E7DCCB]/70 hover:border-[#7C4A28]"
              >
                <Store size={17} className="text-[#7C4A28]" />
                Discover business opportunities
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="relative flex-1 min-h-[300px] sm:min-h-[380px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#D2C2AD] bg-[#E7DCCB] shadow-[0_14px_36px_rgba(43,28,18,0.10)]">
              {!imgError ? (
                <img
                  src={heroAerialImg.src}
                  alt="Aerial view of a walkable neighborhood with tree-lined streets, parks, and corner storefronts"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#E7DCCB] to-[#D2C2AD] p-8 text-center">
                  <Compass size={36} className="text-[#7C4A28] mb-3" />
                  <p className="font-display text-xl text-[#2B1C12]">Geographical &amp; Market Intelligence</p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#2B1C12]/70 via-[#2B1C12]/25 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#FAF7F2]/95 backdrop-blur-xs border border-[#D2C2AD] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-sm">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#7C4A28]">Live area inspection</p>
                  <p className="text-sm text-[#2B1C12] truncate">
                    500 m to 5 km radius analysis · OpenStreetMap, WorldPop &amp; Open-Meteo
                  </p>
                </div>
                <Link
                  href="/explore?lat=31.5204&lng=74.3587&name=Lahore&autostart=1"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C4A28] hover:text-[#5F381D] whitespace-nowrap shrink-0"
                >
                  Open Lahore sample <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
