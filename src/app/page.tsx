import Link from "next/link";
import { ArrowRight, Building2, Compass, GitCompare, Store, Users } from "lucide-react";
import { HomeHero } from "@/components/layout/HomeHero";
import { ProductFrame } from "@/components/layout/ProductFrame";
import { mapConfig } from "@/config/env";
import livingImg from "@/assets/images/journey_area_living_1796541545265.jpg";
import businessImg from "@/assets/images/journey_business_retail_1796541545607.jpg";
import topographyImg from "@/assets/images/editorial_topography_map_1796541546719.jpg";

const SOURCES = [
  {
    question: "Place search & coordinates",
    source: "Nominatim & OpenStreetMap",
    detail: "Resolves neighborhoods, landmarks, and street names into coordinates.",
  },
  {
    question: "Nearby businesses & services",
    source: "OpenStreetMap via Overpass",
    detail: "Maps hospitals, schools, transit stops, shops, parks, and competitors.",
  },
  {
    question: "Residential population context",
    source: "WorldPop modeled grids",
    detail: "Estimates residents within your exact analysis circle.",
  },
  {
    question: "Weather, air quality & terrain",
    source: "Open-Meteo models",
    detail: "Retrieves current temperature, precipitation, PM2.5, AQI, and elevation.",
  },
  {
    question: "Local reviews & customer needs",
    source: "GeoScope Marketplace",
    detail: "Displays registered local businesses, community reviews, and submitted requests.",
  },
];

export default function HomePage() {
  const map = mapConfig();
  return (
    <main>
      <HomeHero />

      {/* Section 1: Two Primary User Journeys */}
      <section className="py-16 lg:py-20 bg-[#FAF7F2] border-b border-[#D2C2AD]/70">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-medium text-[#7C4A28] mb-2">Two primary ways to use GeoScope</p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.2rem] font-semibold text-[#2B1C12]">
              Built for homebuyers, renters, and local entrepreneurs
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Journey 1: Area & Property */}
            <article className="flex flex-col rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(43,28,18,0.05)]">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#E7DCCB]">
                <img
                  src={livingImg.src}
                  alt="Leafy walkable residential street with sandstone homes and morning sunlight"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-semibold text-[#7C4A28] mb-1.5">01. Living, renting &amp; property</p>
                  <h3 className="font-display text-2xl font-semibold text-[#2B1C12]">
                    Know a neighborhood before you move
                  </h3>
                  <p className="mt-3 text-[0.97rem] leading-relaxed text-[#6B5344]">
                    Check how close daily essentials actually are—clinics, schools, groceries, parks, and transit stops—alongside current air quality, weather, and elevation.
                  </p>
                  <div className="mt-5 rounded-xl bg-[#F4EFE6] border border-[#D2C2AD]/70 p-4 text-sm text-[#2B1C12]">
                    <span className="font-semibold text-[#7C4A28]">Practical example:</span>{" "}
                    Compare two residential sectors within a 1 km radius to see which has closer clinics, fewer traffic bottlenecks, and walkable grocery access.
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/explore?purpose=living"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#7C4A28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#5F381D] transition-colors"
                  >
                    <Compass size={16} />
                    Explore an area
                  </Link>
                  <Link
                    href="/explore?purpose=property"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#2B1C12] hover:border-[#7C4A28] transition-colors"
                  >
                    <Building2 size={15} className="text-[#7C4A28]" />
                    Evaluate a property
                  </Link>
                </div>
              </div>
            </article>

            {/* Journey 2: Business & Investment */}
            <article className="flex flex-col rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(43,28,18,0.05)]">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#E7DCCB]">
                <img
                  src={businessImg.src}
                  alt="Independent corner cafe and retail storefront on a sunny walkable street"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-semibold text-[#7C4A28] mb-1.5">02. Business &amp; investment</p>
                  <h3 className="font-display text-2xl font-semibold text-[#2B1C12]">
                    Evaluate demand and competition first
                  </h3>
                  <p className="mt-3 text-[0.97rem] leading-relaxed text-[#6B5344]">
                    Pick a business category—pharmacy, cafe, clinic, grocery, or gym—to map direct competitors, complementary traffic anchors, modeled residents, and expressed local needs.
                  </p>
                  <div className="mt-5 rounded-xl bg-[#F4EFE6] border border-[#D2C2AD]/70 p-4 text-sm text-[#2B1C12]">
                    <span className="font-semibold text-[#7C4A28]">Practical example:</span>{" "}
                    Before leasing retail space for a pharmacy, inspect how many competing pharmacies operate nearby, how close hospitals or clinics are, and how many residents live within 1–2 km.
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/explore?purpose=business&category=pharmacy"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#3C2616] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#2B1C12] transition-colors"
                  >
                    <Store size={16} />
                    Discover business opportunities
                  </Link>
                  <Link
                    href="/marketplace"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#2B1C12] hover:border-[#7C4A28] transition-colors"
                  >
                    Browse marketplace
                  </Link>
                </div>
              </div>
            </article>
          </div>

          {/* Secondary tools strip */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              href="/compare"
              className="flex items-center justify-between gap-4 rounded-xl border border-[#D2C2AD] bg-[#F4EFE6] px-5 py-4 hover:bg-[#FFFFFF] hover:border-[#7C4A28] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <GitCompare size={18} className="text-[#7C4A28] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2B1C12]">Compare two locations</p>
                  <p className="text-xs text-[#6B5344] truncate">Run the same criteria side by side</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-[#6B5344] shrink-0" />
            </Link>
            <Link
              href="/explore?purpose=community"
              className="flex items-center justify-between gap-4 rounded-xl border border-[#D2C2AD] bg-[#F4EFE6] px-5 py-4 hover:bg-[#FFFFFF] hover:border-[#7C4A28] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Users size={18} className="text-[#7C4A28] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2B1C12]">Community &amp; research</p>
                  <p className="text-xs text-[#6B5344] truncate">Health &amp; education access vs. population</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-[#6B5344] shrink-0" />
            </Link>
            <Link
              href="/marketplace/register"
              className="flex items-center justify-between gap-4 rounded-xl border border-[#D2C2AD] bg-[#F4EFE6] px-5 py-4 hover:bg-[#FFFFFF] hover:border-[#7C4A28] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Store size={18} className="text-[#7C4A28] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2B1C12]">List your local business</p>
                  <p className="text-xs text-[#6B5344] truncate">Appear in neighborhood discovery</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-[#6B5344] shrink-0" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Live Map Preview */}
      <section className="py-16 lg:py-20 bg-[#E7DCCB] border-b border-[#D2C2AD]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#7C4A28] mb-2">Live map workspace</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B1C12]">
                See real geography, never fabricated scores
              </h2>
            </div>
            <p className="text-sm text-[#6B5344] max-w-md">
              Facility counts, distances, and assessments are computed only after you choose a point and radius.
            </p>
          </div>
          <ProductFrame tileUrl={map.tileUrl} attribution={map.attribution} />
        </div>
      </section>

      {/* Section 3: How It Works & Commercial Value */}
      <section className="py-16 lg:py-20 bg-[#F4EFE6] border-b border-[#D2C2AD]/70" id="how-it-works">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-[#D2C2AD] bg-[#E7DCCB] shadow-[0_6px_24px_rgba(43,28,18,0.08)]">
                <img
                  src={topographyImg.src}
                  alt="Crafted topographic relief map and brass compass divider on an architectural desk"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="mt-3 text-xs text-[#6B5344]">
                Every distance, facility count, and environmental figure links back to its public source.
              </p>
            </div>

            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-[#7C4A28] mb-2">How GeoScope works</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B1C12] mb-8">
                From pin drop to confident decision in three steps
              </h2>

              <ol className="space-y-6">
                <li className="flex gap-4 pb-6 border-b border-[#D2C2AD]">
                  <span className="font-mono text-sm font-medium text-[#7C4A28] pt-1 shrink-0">01</span>
                  <div>
                    <h3 className="text-lg font-semibold text-[#2B1C12]">Choose any place or drop a pin</h3>
                    <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
                      Search a city, street, or neighborhood, click directly on the map, or center on your current location.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4 pb-6 border-b border-[#D2C2AD]">
                  <span className="font-mono text-sm font-medium text-[#7C4A28] pt-1 shrink-0">02</span>
                  <div>
                    <h3 className="text-lg font-semibold text-[#2B1C12]">Set your purpose and catchment radius</h3>
                    <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
                      Pick Living, Property, Business Opportunity, or Community Research, and inspect a 500 m to 5 km radius.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="font-mono text-sm font-medium text-[#7C4A28] pt-1 shrink-0">03</span>
                  <div>
                    <h3 className="text-lg font-semibold text-[#2B1C12]">Review structured evidence, compare, or save</h3>
                    <p className="mt-1 text-sm text-[#6B5344] leading-relaxed">
                      Examine mapped services, transit access, environment, and customer demand—then compare two sites or export a printable report.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Actual Data Sources */}
      <section className="py-16 lg:py-20 bg-[#FAF7F2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#7C4A28] mb-2">Transparent provenance</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B1C12]">
                Actual public sources named in every assessment
              </h2>
            </div>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C4A28] hover:underline whitespace-nowrap"
            >
              Read full methodology &amp; limits <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {SOURCES.map((item) => (
              <div
                key={item.question}
                className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#7C4A28]">{item.question}</p>
                  <p className="mt-1.5 font-semibold text-base text-[#2B1C12]">{item.source}</p>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#6B5344]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Closing Invitation */}
      <section className="bg-[#3C2616] text-[#F4EFE6] py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#FAF7F2]">
              Your next decision starts with the right location.
            </h2>
            <p className="mt-3 text-base text-[#E7DCCB]">
              Analyze an area for free without an account, or sign in to save assessments and side-by-side comparisons.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3.5 shrink-0">
            <Link
              href="/explore?purpose=living"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF7F2] px-6 py-3.5 text-sm font-semibold text-[#3C2616] hover:bg-[#FFFFFF] transition-colors whitespace-nowrap"
            >
              Explore an area
            </Link>
            <Link
              href="/explore?purpose=business&category=pharmacy"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7DCCB]/40 px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#FAF7F2]/10 transition-colors whitespace-nowrap"
            >
              Discover business opportunities
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
