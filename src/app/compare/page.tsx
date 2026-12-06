import { CompareWorkspace } from "@/components/comparison/CompareWorkspace";
import { mapConfig } from "@/config/env";

export default function ComparePage() {
  const map = mapConfig();
  return (
    <main>
      <CompareWorkspace tileUrl={map.tileUrl} attribution={map.attribution} />
    </main>
  );
}
