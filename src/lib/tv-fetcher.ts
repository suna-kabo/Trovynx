import type { MarketSnapshot, StockQuote, ThemeDefinition } from "./types";
import {
  BASE_AVG_VOL_10D_FLOOR,
  BASE_MARKET_CAP_FLOOR,
  BASE_PRICE_FLOOR,
  BASE_WEEK_DOLLAR_VOL_FLOOR,
  getNewYorkClock,
} from "./market-math";

const TV_SCAN_URL = "https://scanner.tradingview.com/america/scan";

const TV_COLUMNS = [
  "name",
  "description",
  "exchange",
  "type",
  "subtype",
  "close",
  "change",
  "Perf.W",
  "Perf.1M",
  "volume",
  "average_volume_10d_calc",
  "average_volume_30d_calc",
  "Value.Traded|1W",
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

function parseQuoteRow(row: TvRow): StockQuote | null {
  const [
    name,
    description,
    exchange,
    ,
    ,
    close,
    change,
    perfW,
    perf1M,
    volume,
    avgVol10,
    avgVol30,
    weekDvol,
    marketCap,
    adrDollars,
  ] = row.d;

  if (typeof name !== "string" || typeof close !== "number" || close <= 0) return null;
  const vol = toFinite(volume);
  const av10 = toFinite(avgVol10);
  const av30 = toFinite(avgVol30);
  const dvol = vol !== null ? close * vol : null;
  const avgDvol = av30 !== null ? close * av30 : av10 !== null ? close * av10 : null;
  const adr = toFinite(adrDollars);
  const adrPct = adr !== null && close > 0 ? (adr / close) * 100 : null;

  return {
    ticker: name,
    company: typeof description === "string" ? description : name,
    exchange: typeof exchange === "string" ? exchange : "",
    price: close,
    change1D: toFinite(change),
    change1W: toFinite(perfW),
    change1M: toFinite(perf1M),
    volume: vol,
    avgVolume10D: av10,
    avgVolume30D: av30,
    dollarVolume: dvol,
    avgDollarVolume: avgDvol,
    weekDollarVolume: toFinite(weekDvol),
    marketCap: toFinite(marketCap),
    adrPct,
  };
}

async function fetchEligibleUniverse(): Promise<Record<string, StockQuote>> {
  const response = await fetch(TV_SCAN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: JSON.stringify({
      filter: [
        { left: "market_cap_basic", operation: "egreater", right: BASE_MARKET_CAP_FLOOR },
        { left: "close", operation: "egreater", right: BASE_PRICE_FLOOR },
        { left: "type", operation: "in_range", right: ["stock", "dr"] },
        { left: "exchange", operation: "in_range", right: ["NYSE", "NASDAQ"] },
        { left: "average_volume_10d_calc", operation: "greater", right: BASE_AVG_VOL_10D_FLOOR },
        { left: "Value.Traded|1W", operation: "greater", right: BASE_WEEK_DOLLAR_VOL_FLOOR },
      ],
      columns: [...TV_COLUMNS],
      sort: { sortBy: "Value.Traded|1W", sortOrder: "desc" },
      range: [0, 3500],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TradingView universe scan failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TvResponse;
  const quotes: Record<string, StockQuote> = {};

  for (const row of payload.data ?? []) {
    const type = row.d[3];
    const subtype = row.d[4];
    if (type !== "dr" && subtype !== "common") continue;
    const quote = parseQuoteRow(row);
    if (!quote) continue;
    const existing = quotes[quote.ticker];
    if (!existing || (quote.weekDollarVolume ?? 0) > (existing.weekDollarVolume ?? 0)) {
      quotes[quote.ticker] = quote;
    }
  }

  return quotes;
}

async function fetchBenchmarks(): Promise<Record<string, StockQuote>> {
  const response = await fetch(TV_SCAN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: JSON.stringify({
      filter: [{ left: "name", operation: "in_range", right: BENCHMARK_TICKERS }],
      columns: [...TV_COLUMNS],
      range: [0, 20],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TradingView benchmark scan failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TvResponse;
  const benchmarks: Record<string, StockQuote> = {};

  for (const row of payload.data ?? []) {
    const quote = parseQuoteRow(row);
    if (!quote || !BENCHMARK_TICKERS.includes(quote.ticker)) continue;
    const existing = benchmarks[quote.ticker];
    if (!existing || (quote.dollarVolume ?? 0) > (existing.dollarVolume ?? 0)) {
      benchmarks[quote.ticker] = quote;
    }
  }

  return benchmarks;
}

export async function fetchLiveSnapshot(themes: ThemeDefinition[]): Promise<{
  snapshot: MarketSnapshot;
  eligibleUniverseCount: number;
  themeTickerCount: number;
}> {
  const themeTickerSet = new Set(themes.flatMap((t) => t.tickers.map((m) => m.ticker)));
  const [universeQuotes, benchmarks] = await Promise.all([
    fetchEligibleUniverse(),
    fetchBenchmarks(),
  ]);

  const quotes: Record<string, StockQuote> = {};
  for (const ticker of themeTickerSet) {
    if (universeQuotes[ticker]) {
      quotes[ticker] = universeQuotes[ticker];
    }
  }

  const now = new Date();
  const nyClock = getNewYorkClock(now);
  const snapshot: MarketSnapshot = {
    sessionDate: nyClock.dateStr,
    updatedAt: now.toISOString(),
    benchmarks,
    quotes,
  };

  return {
    snapshot,
    eligibleUniverseCount: Object.keys(universeQuotes).length,
    themeTickerCount: themeTickerSet.size,
  };
}
