import fs from "node:fs";
import path from "node:path";
import type { MarketSnapshot, ThemeDefinition } from "../src/lib/types";
import { shouldRunPostCloseSync } from "../src/lib/market-math";
import { fetchLiveSnapshot } from "../src/lib/tv-fetcher";

async function main(): Promise<void> {
  const scheduled = process.argv.includes("--scheduled");
  const root = process.cwd();
  const themesPath = path.join(root, "src", "data", "themes.json");
  const snapshotPath = path.join(root, "src", "data", "snapshot.json");

  let lastSyncedDate: string | null = null;
  if (fs.existsSync(snapshotPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(snapshotPath, "utf8")) as MarketSnapshot;
      lastSyncedDate = prev.sessionDate ?? null;
    } catch {
      lastSyncedDate = null;
    }
  }

  if (scheduled) {
    const gate = shouldRunPostCloseSync(new Date(), lastSyncedDate);
    if (!gate.shouldRun) {
      console.log(`Skipped scheduled sync (${gate.reason}) for NY date ${gate.nyDate}`);
      return;
    }
  }

  const themes = JSON.parse(fs.readFileSync(themesPath, "utf8")) as ThemeDefinition[];
  const { snapshot, eligibleUniverseCount, themeTickerCount } = await fetchLiveSnapshot(themes);

  fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));
  console.log(
    `Synced ${Object.keys(snapshot.quotes).length}/${themeTickerCount} theme tickers from ${eligibleUniverseCount} eligible US stocks for session ${snapshot.sessionDate}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
