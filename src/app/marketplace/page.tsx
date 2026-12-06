import { MarketplaceBoard } from "@/components/marketplace/MarketplaceBoard";
import { mapConfig } from "@/config/env";

export default function MarketplacePage() {
  const map = mapConfig();
  return (
    <main>
      <MarketplaceBoard tileUrl={map.tileUrl} attribution={map.attribution} />
    </main>
  );
}
