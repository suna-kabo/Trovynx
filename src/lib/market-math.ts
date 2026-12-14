import type {
  LiquidityFloor,
  MarketSnapshot,
  StockQuote,
  ThemeDefinition,
  ThemeMemberView,
  ThemeSummary,
  TickerSearchHit,
  Timeframe,
} from "./types";

export const BASE_MARKET_CAP_FLOOR = 100_000_000;
export const BASE_PRICE_FLOOR = 5;
export const BASE_AVG_VOL_10D_FLOOR = 500_000;
export const BASE_MONTH_DOLLAR_VOL_FLOOR = 1_000_000_000;
export const TRADING_DAYS_PER_MONTH = 21;
export const ALLOWED_EXCHANGES = new Set(["NYSE", "NASDAQ"]);

export function median(values: number[]): number | null {
  const clean = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (clean.length === 0) return null;
  const mid = Math.floor(clean.length / 2);
  if (clean.length % 2 === 1) return clean[mid];
  return (clean[mid - 1] + clean[mid]) / 2;
}

export function getTimeframeValue(
  item: { change1D: number | null; change1W: number | null; change1M: number | null },
  timeframe: Timeframe
): number | null {
  if (timeframe === "1D") return item.change1D;
  if (timeframe === "1W") return item.change1W;
  return item.change1M;
}

export function getThemeTimeframeValue(
  theme: Pick<ThemeSummary, "median1D" | "median1W" | "median1M">,
  timeframe: Timeframe
): number | null {
  if (timeframe === "1D") return theme.median1D;
  if (timeframe === "1W") return theme.median1W;
  return theme.median1M;
}

export function passesEligibility(quote: StockQuote, liquidityFloor: LiquidityFloor): boolean {
  if (!Number.isFinite(quote.price) || quote.price < BASE_PRICE_FLOOR) return false;
  if (!ALLOWED_EXCHANGES.has(quote.exchange)) return false;
  if (quote.marketCap === null || quote.marketCap < BASE_MARKET_CAP_FLOOR) return false;
  if (quote.avgVolume10D === null || quote.avgVolume10D <= BASE_AVG_VOL_10D_FLOOR) return false;
  const dailyAvgDvol =
    quote.avgVolume30D !== null
      ? quote.price * quote.avgVolume30D
      : quote.avgDollarVolume ?? quote.price * quote.avgVolume10D;
  const rollingMonthDvol = dailyAvgDvol * TRADING_DAYS_PER_MONTH;
  if (rollingMonthDvol <= BASE_MONTH_DOLLAR_VOL_FLOOR) return false;
  if (liquidityFloor > 0) {
    if (dailyAvgDvol < liquidityFloor) return false;
  }
  return true;
}

export function buildThemeSummaries(
  themes: ThemeDefinition[],
  snapshot: MarketSnapshot,
  timeframe: Timeframe,
  liquidityFloor: LiquidityFloor,
  includeBiotech: boolean
): ThemeSummary[] {
  const activeThemes = themes.filter((t) => includeBiotech || !t.hiddenByDefault);

  const tickerThemeIndex = new Map<string, Array<{ id: string; name: string }>>();
  for (const theme of activeThemes) {
    for (const member of theme.tickers) {
      const list = tickerThemeIndex.get(member.ticker) ?? [];
      list.push({ id: theme.id, name: theme.name });
      tickerThemeIndex.set(member.ticker, list);
    }
  }

  const summaries: ThemeSummary[] = activeThemes.map((theme) => {
    const eligibleMembers: ThemeMemberView[] = [];
    for (const def of theme.tickers) {
      const quote = snapshot.quotes[def.ticker];
      if (!quote || !passesEligibility(quote, liquidityFloor)) continue;
      const otherThemes = (tickerThemeIndex.get(def.ticker) ?? []).filter((t) => t.id !== theme.id);
      eligibleMembers.push({
        ticker: quote.ticker,
        company: quote.company || def.company,
        exchange: quote.exchange,
        price: quote.price,
        change1D: quote.change1D,
        change1W: quote.change1W,
        change1M: quote.change1M,
        dollarVolume: quote.dollarVolume,
        avgDollarVolume: quote.avgDollarVolume,
        marketCap: quote.marketCap,
        adrPct: quote.adrPct,
        otherThemes,
      });
    }

    eligibleMembers.sort((a, b) => {
      const va = getTimeframeValue(a, timeframe) ?? -Infinity;
      const vb = getTimeframeValue(b, timeframe) ?? -Infinity;
      return vb - va;
    });

    const d1Vals = eligibleMembers.map((m) => m.change1D).filter((v): v is number => v !== null);
    const w1Vals = eligibleMembers.map((m) => m.change1W).filter((v): v is number => v !== null);
    const m1Vals = eligibleMembers.map((m) => m.change1M).filter((v): v is number => v !== null);

    const activeVals = eligibleMembers
      .map((m) => getTimeframeValue(m, timeframe))
      .filter((v): v is number => v !== null);

    const advancingCount = activeVals.filter((v) => v > 0).length;
    const breadthPct = activeVals.length > 0 ? (advancingCount / activeVals.length) * 100 : null;
    const totalDollarVolume = eligibleMembers.reduce((sum, m) => sum + (m.dollarVolume ?? m.avgDollarVolume ?? 0), 0);

    return {
      id: theme.id,
      name: theme.name,
      hiddenByDefault: theme.hiddenByDefault,
      weeklyRank: null,
      totalRankedThemes: 0,
      median1D: median(d1Vals),
      median1W: median(w1Vals),
      median1M: median(m1Vals),
      advancingCount,
      eligibleCount: eligibleMembers.length,
      totalDefinedCount: theme.tickers.length,
      breadthPct,
      totalDollarVolume,
      leader: eligibleMembers.length > 0 ? eligibleMembers[0] : null,
      laggard: eligibleMembers.length > 0 ? eligibleMembers[eligibleMembers.length - 1] : null,
      members: eligibleMembers,
    };
  });

  const rankedByWeek = summaries
    .filter((s) => s.median1W !== null)
    .sort((a, b) => (b.median1W ?? -Infinity) - (a.median1W ?? -Infinity));
  const totalRanked = rankedByWeek.length;
  const rankMap = new Map<string, number>();
  rankedByWeek.forEach((item, index) => {
    rankMap.set(item.id, index + 1);
  });

  for (const s of summaries) {
    s.weeklyRank = rankMap.get(s.id) ?? null;
    s.totalRankedThemes = totalRanked;
  }

  summaries.sort((a, b) => {
    const va = getThemeTimeframeValue(a, timeframe) ?? -Infinity;
    const vb = getThemeTimeframeValue(b, timeframe) ?? -Infinity;
    return vb - va;
  });

  return summaries;
}

export function searchTickers(
  query: string,
  themes: ThemeDefinition[],
  summaries: ThemeSummary[],
  snapshot: MarketSnapshot,
  includeBiotech: boolean
): TickerSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const summaryById = new Map(summaries.map((s) => [s.id, s]));
  const activeThemes = themes.filter((t) => includeBiotech || !t.hiddenByDefault);
  const hitMap = new Map<string, TickerSearchHit>();

  for (const theme of activeThemes) {
    const summary = summaryById.get(theme.id);
    for (const def of theme.tickers) {
      const quote = snapshot.quotes[def.ticker];
      const company = quote?.company || def.company;
      const tickerLower = def.ticker.toLowerCase();
      const companyLower = company.toLowerCase();
      if (!tickerLower.includes(q) && !companyLower.includes(q)) continue;

      let existing = hitMap.get(def.ticker);
      if (!existing) {
        existing = {
          ticker: def.ticker,
          company,
          price: quote?.price ?? null,
          change1D: quote?.change1D ?? null,
          change1W: quote?.change1W ?? null,
          change1M: quote?.change1M ?? null,
          themes: [],
        };
        hitMap.set(def.ticker, existing);
      }

      if (!existing.themes.some((t) => t.id === theme.id)) {
        existing.themes.push({
          id: theme.id,
          name: theme.name,
          weeklyRank: summary?.weeklyRank ?? null,
          totalRankedThemes: summary?.totalRankedThemes ?? 0,
          median1D: summary?.median1D ?? null,
          median1W: summary?.median1W ?? null,
          median1M: summary?.median1M ?? null,
        });
      }
    }
  }

  return Array.from(hitMap.values()).sort((a, b) => {
    const aExact = a.ticker.toLowerCase() === q ? 0 : a.ticker.toLowerCase().startsWith(q) ? 1 : 2;
    const bExact = b.ticker.toLowerCase() === q ? 0 : b.ticker.toLowerCase().startsWith(q) ? 1 : 2;
    if (aExact !== bExact) return aExact - bExact;
    return a.ticker.localeCompare(b.ticker);
  });
}

const US_MARKET_HOLIDAYS = new Set([
  "2026-01-01",
  "2026-01-19",
  "2026-02-16",
  "2026-04-03",
  "2026-05-25",
  "2026-06-19",
  "2026-07-03",
  "2026-09-07",
  "2026-11-26",
  "2026-12-25",
  "2027-01-01",
  "2027-01-18",
  "2027-02-15",
  "2027-03-26",
  "2027-05-31",
  "2027-06-18",
  "2027-07-05",
  "2027-09-06",
  "2027-11-25",
  "2027-12-24",
]);

export function getNewYorkClock(nowUtc: Date): {
  dateStr: string;
  weekday: string;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(nowUtc);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const hourRaw = Number(get("hour"));
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: get("weekday"),
    hour: hourRaw === 24 ? 0 : hourRaw,
    minute: Number(get("minute")),
  };
}

export function shouldRunPostCloseSync(nowUtc: Date, lastSyncedDateNy: string | null): {
  shouldRun: boolean;
  reason: string;
  nyDate: string;
} {
  const ny = getNewYorkClock(nowUtc);
  if (ny.weekday === "Sat" || ny.weekday === "Sun") {
    return { shouldRun: false, reason: "weekend", nyDate: ny.dateStr };
  }
  if (US_MARKET_HOLIDAYS.has(ny.dateStr)) {
    return { shouldRun: false, reason: "holiday", nyDate: ny.dateStr };
  }
  const minutesSinceMidnight = ny.hour * 60 + ny.minute;
  if (minutesSinceMidnight < 16 * 60 + 20) {
    return { shouldRun: false, reason: "before-close-window", nyDate: ny.dateStr };
  }
  if (lastSyncedDateNy === ny.dateStr) {
    return { shouldRun: false, reason: "already-synced", nyDate: ny.dateStr };
  }
  return { shouldRun: true, reason: "post-close-ready", nyDate: ny.dateStr };
}
