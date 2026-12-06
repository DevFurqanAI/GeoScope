import { Explorer } from "@/components/analysis/Explorer";
import { mapConfig } from "@/config/env";
import { BUSINESS_CATEGORIES, PURPOSE_LABELS, RADII, type BusinessCategory, type Purpose, type RadiusMeters } from "@/config/categories";

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const map = mapConfig();
  const lat = Number(one(params.lat));
  const lng = Number(one(params.lng));
  const purpose = one(params.purpose);
  const radius = Number(one(params.radius));
  const category = one(params.category);
  return (
    <main>
      <Explorer
        key={JSON.stringify(params)}
        tileUrl={map.tileUrl}
        attribution={map.attribution}
        initial={{
          query: one(params.q),
          latitude: Number.isFinite(lat) ? lat : undefined,
          longitude: Number.isFinite(lng) ? lng : undefined,
          name: one(params.name),
          purpose: purpose && purpose in PURPOSE_LABELS ? purpose as Purpose : undefined,
          radius: (RADII as readonly number[]).includes(radius) ? radius as RadiusMeters : undefined,
          category: category && category in BUSINESS_CATEGORIES ? category as BusinessCategory : undefined,
          autostart: one(params.autostart) === "1",
        }}
      />
    </main>
  );
}
