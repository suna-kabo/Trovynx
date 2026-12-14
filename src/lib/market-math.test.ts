import { describe, expect, it } from "vitest";
import {
  buildThemeSummaries,
  median,
  passesEligibility,
  searchTickers,
  shouldRunPostCloseSync,
} from "./market-math";
import type { MarketSnapshot, StockQuote, ThemeDefinition } from "./types";

function makeQuote(overrides: Partial<StockQuote> & { ticker: string }): StockQuote {
  return {
    ticker: overrides.ticker,
    company: overrides.company ?? `${overrides.ticker} Corp`,
    exchange: overrides.exchange ?? "NASDAQ",
    price: overrides.price ?? 100,
    change1D: overrides.change1D ?? 1.5,
    change1W: overrides.change1W ?? 4.0,
    change1M: overrides.change1M ?? 10.0,
    volume: overrides.volume ?? 2_000_000,
    avgVolume10D: overrides.avgVolume10D ?? 2_000_000,
    avgVolume30D: overrides.avgVolume30D ?? 2_000_000,
    dollarVolume: overrides.dollarVolume ?? 200_000_000,
    avgDollarVolume: overrides.avgDollarVolume ?? 200_000_000,
    weekDollarVolume: overrides.weekDollarVolume ?? 1_000_000_000,
    marketCap: overrides.marketCap ?? 10_000_000_000,
    adrPct: overrides.adrPct ?? 4.5,
  };
}

describe("median", () => {
  it("computes median robustly with outliers", () => {
    expect(median([1, 2, 40])).toBe(2);
    expect(median([1, 2, 4, 40])).toBe(3);
    expect(median([])).toBeNull();
  });
});

describe("passesEligibility", () => {
  it("enforces all 6 base scanner rules plus UI liquidity floors", () => {
    const liquid = makeQuote({ ticker: "NVDA", avgVolume30D: 6_000_000, avgDollarVolume: 600_000_000 });
    const mid = makeQuote({ ticker: "IONQ", avgVolume30D: 800_000, avgDollarVolume: 80_000_000 });
    const lowPrice = makeQuote({ ticker: "PENNY", price: 4.5 });
    const lowVol10D = makeQuote({ ticker: "THIN", avgVolume10D: 400_000 });
    const lowMonthDvol = makeQuote({
      ticker: "QUIET",
      price: 20,
      avgVolume10D: 1_000_000,
      avgVolume30D: 1_000_000,
      avgDollarVolume: 20_000_000,
    });
    const mondayMorningReset = makeQuote({
      ticker: "LEN",
      price: 150,
      avgVolume10D: 1_500_000,
      avgVolume30D: 1_500_000,
      avgDollarVolume: 225_000_000,
      weekDollarVolume: 2_000_000,
    });
    const otcStock = makeQuote({ ticker: "OTCX", exchange: "OTC" });

    expect(passesEligibility(liquid, 0)).toBe(true);
    expect(passesEligibility(liquid, 500_000_000)).toBe(true);
    expect(passesEligibility(mid, 50_000_000)).toBe(true);
    expect(passesEligibility(mid, 100_000_000)).toBe(false);
    expect(passesEligibility(lowPrice, 0)).toBe(false);
    expect(passesEligibility(lowVol10D, 0)).toBe(false);
    expect(passesEligibility(lowMonthDvol, 0)).toBe(false);
    expect(passesEligibility(mondayMorningReset, 0)).toBe(true);
    expect(passesEligibility(otcStock, 0)).toBe(false);
  });
});

describe("buildThemeSummaries and searchTickers", () => {
  const themes: ThemeDefinition[] = [
    {
      id: "memory-storage",
      name: "Memory & Storage",
      hiddenByDefault: false,
      tickers: [
        { ticker: "MU", company: "Micron Technology" },
        { ticker: "WDC", company: "Western Digital" },
      ],
    },
    {
      id: "semiconductors",
      name: "Semiconductors",
      hiddenByDefault: false,
      tickers: [
        { ticker: "MU", company: "Micron Technology" },
        { ticker: "NVDA", company: "NVIDIA" },
      ],
    },
    {
      id: "biotechnology",
      name: "Biotechnology",
      hiddenByDefault: true,
      tickers: [{ ticker: "AMGN", company: "Amgen" }],
    },
  ];

  const snapshot: MarketSnapshot = {
    sessionDate: "2026-12-03",
    updatedAt: "2026-12-03T21:30:00.000Z",
    benchmarks: {},
    quotes: {
      MU: makeQuote({ ticker: "MU", company: "Micron Technology", change1D: 6.0, change1W: 12.0, change1M: 20.0 }),
      WDC: makeQuote({ ticker: "WDC", company: "Western Digital", change1D: 2.0, change1W: 5.0, change1M: 8.0 }),
      NVDA: makeQuote({ ticker: "NVDA", company: "NVIDIA", change1D: -1.0, change1W: 2.0, change1M: -5.0 }),
      AMGN: makeQuote({ ticker: "AMGN", company: "Amgen", change1D: 3.0 }),
    },
  };

  it("hides biotech by default and tracks overlapping themes", () => {
    const summaries = buildThemeSummaries(themes, snapshot, "1D", 0, false);
    expect(summaries.map((s) => s.id)).toEqual(["memory-storage", "semiconductors"]);
    expect(summaries[0].weeklyRank).toBe(1);
    expect(summaries[0].totalRankedThemes).toBe(2);
    expect(summaries[1].weeklyRank).toBe(2);
    expect(summaries[0].median1D).toBe(4.0);
    expect(summaries[0].advancingCount).toBe(2);

    const muInMemory = summaries[0].members.find((m) => m.ticker === "MU");
    expect(muInMemory?.otherThemes).toEqual([{ id: "semiconductors", name: "Semiconductors" }]);

    const withBiotech = buildThemeSummaries(themes, snapshot, "1D", 0, true);
    expect(withBiotech.some((s) => s.id === "biotechnology")).toBe(true);
  });

  it("returns all overlapping themes when searching by ticker", () => {
    const summaries = buildThemeSummaries(themes, snapshot, "1D", 0, false);
    const hits = searchTickers("mu", themes, summaries, snapshot, false);
    expect(hits).toHaveLength(1);
    expect(hits[0].ticker).toBe("MU");
    expect(hits[0].themes.map((t) => t.id).sort()).toEqual(["memory-storage", "semiconductors"]);
  });
});

describe("shouldRunPostCloseSync DST handling", () => {
  it("runs at 20:30 UTC in summer (EDT) and skips duplicate at 21:30 UTC", () => {
    const summer2030 = new Date("2026-07-15T20:30:00Z");
    const summer2130 = new Date("2026-07-15T21:30:00Z");
    expect(shouldRunPostCloseSync(summer2030, "2026-07-14").shouldRun).toBe(true);
    expect(shouldRunPostCloseSync(summer2130, "2026-07-15").shouldRun).toBe(false);
  });

  it("skips 20:30 UTC in winter (EST) and runs at 21:30 UTC", () => {
    const winter2030 = new Date("2026-12-03T20:30:00Z");
    const winter2130 = new Date("2026-12-03T21:30:00Z");
    expect(shouldRunPostCloseSync(winter2030, "2026-12-02").shouldRun).toBe(false);
    expect(shouldRunPostCloseSync(winter2130, "2026-12-02").shouldRun).toBe(true);
  });

  it("skips weekends and US market holidays", () => {
    const saturday = new Date("2026-12-05T21:30:00Z");
    const thanksgiving = new Date("2026-11-26T21:30:00Z");
    expect(shouldRunPostCloseSync(saturday, null).reason).toBe("weekend");
    expect(shouldRunPostCloseSync(thanksgiving, null).reason).toBe("holiday");
  });
});
