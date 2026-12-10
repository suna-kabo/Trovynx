"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import type { LiquidityFloor, MarketSnapshot, ThemeDefinition, Timeframe } from "@/lib/types";
import { buildThemeSummaries, getThemeTimeframeValue, getTimeframeValue } from "@/lib/market-math";
import { formatHktUpdated, UI_COPY, type Locale } from "@/lib/i18n";
import { cn, formatPct } from "@/lib/utils";
import { ThemeHeatmap } from "./theme-heatmap";
import { ThemeTable } from "./theme-table";
import { ThemeDrawer } from "./theme-drawer";
import { TickerSearch } from "./ticker-search";

interface TrovynxDashboardProps {
  themes: ThemeDefinition[];
  snapshot: MarketSnapshot;
}

const TIMEFRAMES: Timeframe[] = ["1D", "1W", "1M"];

const LIQUIDITY_OPTIONS: Array<{ value: LiquidityFloor; label?: string }> = [
  { value: 0 },
  { value: 50_000_000, label: "$50M+" },
  { value: 100_000_000, label: "$100M+" },
  { value: 500_000_000, label: "$500M+" },
];

export function TrovynxDashboard({ themes, snapshot }: TrovynxDashboardProps) {
  const [liveSnapshot, setLiveSnapshot] = useState<MarketSnapshot>(snapshot);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeframe, setTimeframe] = useState<Timeframe>("1W");
  const [view, setView] = useState<"grid" | "table">("table");
  const [liquidityFloor, setLiquidityFloor] = useState<LiquidityFloor>(0);
  const [includeBiotech, setIncludeBiotech] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [highlightedTicker, setHighlightedTicker] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const copy = UI_COPY[locale];

  const refreshMarket = useCallback(async (forceFresh: boolean) => {
    setIsRefreshing(true);
    try {
      const url = forceFresh ? "/api/market?fresh=1" : "/api/market";
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as MarketSnapshot;
      if (next && next.quotes && Object.keys(next.quotes).length > 0) {
        setLiveSnapshot(next);
      }
    } catch {
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshMarket(false);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshMarket(false);
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [refreshMarket]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("trovynx-locale");
      if (saved === "zh-Hant" || saved === "en") {
        setLocale(saved);
      }
    } catch {}
  }, []);

  function handleLocaleChange(next: Locale) {
    setLocale(next);
    try {
      window.localStorage.setItem("trovynx-locale", next);
    } catch {}
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (!inInput && e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const summaries = useMemo(
    () => buildThemeSummaries(themes, liveSnapshot, timeframe, liquidityFloor, includeBiotech),
    [themes, liveSnapshot, timeframe, liquidityFloor, includeBiotech]
  );

  const selectedTheme = useMemo(
    () => summaries.find((s) => s.id === selectedThemeId) ?? null,
    [summaries, selectedThemeId]
  );

  const advancingThemesCount = useMemo(
    () =>
      summaries.filter((s) => {
        const v = getThemeTimeframeValue(s, timeframe);
        return v !== null && v > 0;
      }).length,
    [summaries, timeframe]
  );

  function handleSelectTheme(themeId: string) {
    setSelectedThemeId(themeId);
    setHighlightedTicker(null);
  }

  function handleJumpToTheme(themeId: string, ticker?: string) {
    setSelectedThemeId(themeId);
    setHighlightedTicker(ticker ?? null);
  }

  function handleSwitchTheme(themeId: string, preserveTicker?: string) {
    setSelectedThemeId(themeId);
    setHighlightedTicker(preserveTicker ?? null);
  }

  const benchmarkSymbols = ["SPY", "QQQ", "IWM"];

  return (
    <div className="min-h-screen bg-[#090a0d] text-[#eef1f7]">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#090a0d]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <h1 className="text-[17px] font-semibold tracking-[-0.03em] text-[#eef1f7]">
                Trovynx
              </h1>
              <span className="font-mono text-[12px] text-[#5b6375] tabular-nums">
                {formatHktUpdated(liveSnapshot.updatedAt, locale)}
              </span>
              <button
                type="button"
                disabled={isRefreshing}
                onClick={() => refreshMarket(true)}
                className="rounded-md border border-white/[0.07] bg-[#101218] px-2.5 py-1 text-[11px] font-medium text-[#8c95a8] transition-colors duration-150 hover:border-white/[0.15] hover:text-[#eef1f7] disabled:opacity-50"
              >
                {isRefreshing ? copy.updating : copy.refresh}
              </button>
            </div>

            <div className="hidden items-center gap-4 border-l border-white/[0.07] pl-6 font-mono text-[12px] tabular-nums md:flex">
              {benchmarkSymbols.map((sym) => {
                const quote = liveSnapshot.benchmarks[sym];
                const val = quote ? getTimeframeValue(quote, timeframe) : null;
                return (
                  <div key={sym} className="flex items-center gap-1.5">
                    <span className="text-[#8c95a8]">{sym}</span>
                    <span
                      className={cn(
                        val !== null && val > 0 && "text-[#22c58b]",
                        val !== null && val < 0 && "text-[#f05a68]",
                        (val === null || val === 0) && "text-[#5b6375]"
                      )}
                    >
                      {formatPct(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-6 rounded-lg border border-white/[0.08] bg-[#101218] px-3.5 py-1.5 text-[13px] text-[#8c95a8] transition-colors duration-150 hover:border-white/[0.16] hover:text-[#eef1f7]"
            >
              <span>{copy.searchTrigger}</span>
              <span className="font-mono text-[11px] text-[#5b6375]">/</span>
            </button>

            <div className="relative flex items-center rounded-lg border border-white/[0.07] bg-[#101218] p-0.5">
              {TIMEFRAMES.map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={cn(
                      "relative z-10 rounded-md px-3 py-1 font-mono text-[12px] font-medium transition-colors duration-150",
                      active ? "text-[#eef1f7]" : "text-[#8c95a8] hover:text-[#c5ccda]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="timeframe-pill"
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className="absolute inset-0 -z-10 rounded-md bg-[#1d2230]"
                      />
                    )}
                    {tf}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center rounded-lg border border-white/[0.07] bg-[#101218] p-0.5 text-[12px] font-medium">
              <button
                type="button"
                onClick={() => handleLocaleChange("en")}
                className={cn(
                  "rounded-md px-2 py-1 transition-colors duration-150",
                  locale === "en" ? "bg-[#1d2230] text-[#eef1f7]" : "text-[#8c95a8] hover:text-[#c5ccda]"
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLocaleChange("zh-Hant")}
                className={cn(
                  "rounded-md px-2 py-1 transition-colors duration-150",
                  locale === "zh-Hant" ? "bg-[#1d2230] text-[#eef1f7]" : "text-[#8c95a8] hover:text-[#c5ccda]"
                )}
              >
                繁
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-[#101218] p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setView("table")}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors duration-150",
                  view === "table" ? "bg-[#1b202c] text-[#eef1f7]" : "text-[#8c95a8] hover:text-[#c5ccda]"
                )}
              >
                {copy.table}
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors duration-150",
                  view === "grid" ? "bg-[#1b202c] text-[#eef1f7]" : "text-[#8c95a8] hover:text-[#c5ccda]"
                )}
              >
                {copy.overview}
              </button>
            </div>

            <span className="font-mono text-[12px] text-[#8c95a8] tabular-nums">
              {copy.themesAdvancing(advancingThemesCount, summaries.length)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-[#101218] p-0.5 font-mono text-[12px]">
              {LIQUIDITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLiquidityFloor(opt.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors duration-150",
                    liquidityFloor === opt.value
                      ? "bg-[#1b202c] text-[#eef1f7]"
                      : "text-[#8c95a8] hover:text-[#c5ccda]"
                  )}
                >
                  {opt.label ?? copy.all}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIncludeBiotech((prev) => !prev)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150",
                includeBiotech
                  ? "border-white/[0.16] bg-[#1b202c] text-[#eef1f7]"
                  : "border-white/[0.06] bg-[#101218] text-[#8c95a8] hover:text-[#c5ccda]"
              )}
            >
              {includeBiotech ? copy.biotechShown : copy.biotechHidden}
            </button>
          </div>
        </div>

        {view === "grid" ? (
          <ThemeHeatmap
            themes={summaries}
            timeframe={timeframe}
            locale={locale}
            selectedThemeId={selectedThemeId}
            onSelectTheme={handleSelectTheme}
          />
        ) : (
          <ThemeTable
            themes={summaries}
            timeframe={timeframe}
            locale={locale}
            selectedThemeId={selectedThemeId}
            onSelectTheme={handleSelectTheme}
          />
        )}
      </main>

      <ThemeDrawer
        theme={selectedTheme}
        timeframe={timeframe}
        locale={locale}
        highlightedTicker={highlightedTicker}
        onClose={() => {
          setSelectedThemeId(null);
          setHighlightedTicker(null);
        }}
        onSwitchTheme={handleSwitchTheme}
      />

      <TickerSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        themes={themes}
        summaries={summaries}
        snapshot={liveSnapshot}
        timeframe={timeframe}
        locale={locale}
        includeBiotech={includeBiotech}
        onJumpToTheme={handleJumpToTheme}
      />
    </div>
  );
}
