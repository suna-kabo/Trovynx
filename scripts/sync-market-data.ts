import fs from "node:fs";
import path from "node:path";
import type { MarketSnapshot, StockQuote, ThemeDefinition } from "../src/lib/types";
import { getNewYorkClock, shouldRunPostCloseSync } from "../src/lib/market-math";

const TV_SCAN_URL = "https://scanner.tradingview.com/america/scan";

const TV_COLUMNS = [
  "name",
  "description",
  "exchange",
  "close",
  "change",
  "Perf.W",
  "Perf.1M",
  "volume",
  "average_volume_30d_calc",
  "market_cap_basic",
  "ADR",
] as const;

const BENCHMARK_TICKERS = ["SPY", "QQQ", "IWM"];

interface TvRow {
  s: string;
  d: Array<string | number | null>;
}

interface TvResponse {
  data?: TvRow[];
}

function toFinite(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

async function fetchChunk(tickers: string[]): Promise<StockQuote[]> {
  const response = await fetch(TV_SCAN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: JSON.stringify({
      filter: [{ left: "name", operation: "in_range", right: tickers }],
      columns: [...TV_COLUMNS],
      range: [0, tickers.length * 3],
    }),
  });

  if (!response.ok) {
    throw new Error(`TradingView scan failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TvResponse;
  const bestByTicker = new Map<string, StockQuote>();

  for (const row of payload.data ?? []) {
    const [
      name,
      description,
      exchange,
      close,
      change,
      perfW,
      perf1M,
      volume,
      avgVol30,
      marketCap,
      adrDollars,
    ] = row.d;

    if (typeof name !== "string" || typeof close !== "number" || close <= 0) continue;
    const ex = typeof exchange === "string" ? exchange : "";
    const vol = toFinite(volume);
    const avgVol = toFinite(avgVol30);
    const dvol = vol !== null ? close * vol : null;
    const avgDvol = avgVol !== null ? close * avgVol : null;
    const adr = toFinite(adrDollars);
    const adrPct = adr !== null && close > 0 ? (adr / close) * 100 : null;

    const quote: StockQuote = {
      ticker: name,
      company: typeof description === "string" ? description : name,
      exchange: ex,
      price: close,
      change1D: toFinite(change),
      change1W: toFinite(perfW),
      change1M: toFinite(perf1M),
      volume: vol,
      avgVolume30D: avgVol,
      dollarVolume: dvol,
      avgDollarVolume: avgDvol,
      marketCap: toFinite(marketCap),
      adrPct,
    };

    const existing = bestByTicker.get(name);
    if (!existing) {
      bestByTicker.set(name, quote);
    } else {
      const existingPrimary = existing.exchange === "NASDAQ" || existing.exchange === "NYSE" || existing.exchange === "AMEX";
      const nextPrimary = ex === "NASDAQ" || ex === "NYSE" || ex === "AMEX";
      if (!existingPrimary && nextPrimary) {
        bestByTicker.set(name, quote);
      } else if ((quote.avgDollarVolume ?? 0) > (existing.avgDollarVolume ?? 0)) {
        bestByTicker.set(name, quote);
      }
    }
  }

  return Array.from(bestByTicker.values());
}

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

  const now = new Date();
  if (scheduled) {
    const gate = shouldRunPostCloseSync(now, lastSyncedDate);
    if (!gate.shouldRun) {
      console.log(`Skipped scheduled sync (${gate.reason}) for NY date ${gate.nyDate}`);
      return;
    }
  }

  const themes = JSON.parse(fs.readFileSync(themesPath, "utf8")) as ThemeDefinition[];
  const uniqueTickers = Array.from(
    new Set([
      ...BENCHMARK_TICKERS,
      ...themes.flatMap((theme) => theme.tickers.map((member) => member.ticker)),
    ])
  );

  const quotes: Record<string, StockQuote> = {};
  const chunkSize = 120;

  for (let i = 0; i < uniqueTickers.length; i += chunkSize) {
    const chunk = uniqueTickers.slice(i, i + chunkSize);
    const rows = await fetchChunk(chunk);
    for (const q of rows) {
      quotes[q.ticker] = q;
    }
  }

  const benchmarks: Record<string, StockQuote> = {};
  for (const symbol of BENCHMARK_TICKERS) {
    if (quotes[symbol]) {
      benchmarks[symbol] = quotes[symbol];
    }
  }

  const nyClock = getNewYorkClock(now);
  const snapshot: MarketSnapshot = {
    sessionDate: nyClock.dateStr,
    updatedAt: now.toISOString(),
    benchmarks,
    quotes,
  };

  fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));
  console.log(
    `Synced ${Object.keys(quotes).length}/${uniqueTickers.length} tickers for session ${snapshot.sessionDate}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
