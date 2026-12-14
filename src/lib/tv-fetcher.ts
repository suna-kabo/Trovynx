import type { MarketSnapshot, StockQuote, ThemeDefinition } from "./types";
import { getNewYorkClock } from "./market-math";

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
const ALLOWED_EXCHANGES = new Set(["NYSE", "NASDAQ"]);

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
  const avgDvol = av10 !== null ? close * av10 : av30 !== null ? close * av30 : null;
  const rollingWeekDvol = avgDvol !== null ? avgDvol * 5 : toFinite(weekDvol);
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
    weekDollarVolume: rollingWeekDvol,
    marketCap: toFinite(marketCap),
    adrPct,
  };
}

async function fetchTickerChunk(tickers: string[]): Promise<StockQuote[]> {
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
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TradingView chunk scan failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TvResponse;
  const bestByTicker = new Map<string, StockQuote>();

  for (const row of payload.data ?? []) {
    const type = row.d[3];
    const subtype = row.d[4];
    if (type !== "dr" && subtype !== "common") continue;
    const quote = parseQuoteRow(row);
    if (!quote || !ALLOWED_EXCHANGES.has(quote.exchange)) continue;
    const existing = bestByTicker.get(quote.ticker);
    if (!existing || (quote.avgDollarVolume ?? 0) > (existing.avgDollarVolume ?? 0)) {
      bestByTicker.set(quote.ticker, quote);
    }
  }

  return Array.from(bestByTicker.values());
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
  const allThemeTickers = Array.from(
    new Set(themes.flatMap((t) => t.tickers.map((m) => m.ticker)))
  );

  const chunkSize = 180;
  const chunks: string[][] = [];
  for (let i = 0; i < allThemeTickers.length; i += chunkSize) {
    chunks.push(allThemeTickers.slice(i, i + chunkSize));
  }

  const [chunkResults, benchmarks] = await Promise.all([
    Promise.all(chunks.map((chunk) => fetchTickerChunk(chunk))),
    fetchBenchmarks(),
  ]);

  const quotes: Record<string, StockQuote> = {};
  for (const list of chunkResults) {
    for (const q of list) {
      quotes[q.ticker] = q;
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
    eligibleUniverseCount: Object.keys(quotes).length,
    themeTickerCount: allThemeTickers.length,
  };
}
