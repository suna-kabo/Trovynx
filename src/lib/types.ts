export type Timeframe = "1D" | "1W" | "1M";

export type LiquidityFloor = 0 | 50_000_000 | 100_000_000 | 500_000_000;

export interface ThemeTicker {
  ticker: string;
  company: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  hiddenByDefault: boolean;
  tickers: ThemeTicker[];
}

export interface StockQuote {
  ticker: string;
  company: string;
  exchange: string;
  price: number;
  change1D: number | null;
  change1W: number | null;
  change1M: number | null;
  volume: number | null;
  avgVolume10D: number | null;
  avgVolume30D: number | null;
  dollarVolume: number | null;
  avgDollarVolume: number | null;
  weekDollarVolume: number | null;
  marketCap: number | null;
  adrPct: number | null;
}

export interface MarketSnapshot {
  sessionDate: string;
  updatedAt: string;
  benchmarks: Record<string, StockQuote>;
  quotes: Record<string, StockQuote>;
}

export interface ThemeMemberView {
  ticker: string;
  company: string;
  exchange: string;
  price: number;
  change1D: number | null;
  change1W: number | null;
  change1M: number | null;
  dollarVolume: number | null;
  avgDollarVolume: number | null;
  marketCap: number | null;
  adrPct: number | null;
  otherThemes: Array<{ id: string; name: string }>;
}

export interface ThemeSummary {
  id: string;
  name: string;
  hiddenByDefault: boolean;
  weeklyRank: number | null;
  totalRankedThemes: number;
  median1D: number | null;
  median1W: number | null;
  median1M: number | null;
  advancingCount: number;
  eligibleCount: number;
  totalDefinedCount: number;
  breadthPct: number | null;
  totalDollarVolume: number;
  leader: ThemeMemberView | null;
  laggard: ThemeMemberView | null;
  members: ThemeMemberView[];
}

export interface TickerSearchHit {
  ticker: string;
  company: string;
  price: number | null;
  change1D: number | null;
  change1W: number | null;
  change1M: number | null;
  themes: Array<{
    id: string;
    name: string;
    weeklyRank: number | null;
    totalRankedThemes: number;
    median1D: number | null;
    median1W: number | null;
    median1M: number | null;
  }>;
}
