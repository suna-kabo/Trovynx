import themesData from "@/data/themes.json";
import snapshotData from "@/data/snapshot.json";
import type { MarketSnapshot, ThemeDefinition } from "@/lib/types";
import { TrovynxDashboard } from "@/components/trovynx-dashboard";

export default function HomePage() {
  return (
    <TrovynxDashboard
      themes={themesData as ThemeDefinition[]}
      snapshot={snapshotData as MarketSnapshot}
    />
  );
}
