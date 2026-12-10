"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MarketSnapshot, ThemeDefinition, ThemeSummary, Timeframe } from "@/lib/types";
import { searchTickers } from "@/lib/market-math";
import { getThemeDisplayName, THEME_NAMES_ZH, UI_COPY, type Locale } from "@/lib/i18n";
import { cn, formatPct, formatPrice } from "@/lib/utils";

interface TickerSearchProps {
  open: boolean;
  onClose: () => void;
  themes: ThemeDefinition[];
  summaries: ThemeSummary[];
  snapshot: MarketSnapshot;
  timeframe: Timeframe;
  locale: Locale;
  includeBiotech: boolean;
  onJumpToTheme: (themeId: string, ticker?: string) => void;
}

export function TickerSearch({
  open,
  onClose,
  themes,
  summaries,
  snapshot,
  timeframe,
  locale,
  includeBiotech,
  onJumpToTheme,
}: TickerSearchProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const copy = UI_COPY[locale];

  useEffect(() => {
    if (open) {
      setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const tickerHits = useMemo(
    () => searchTickers(query, themes, summaries, snapshot, includeBiotech).slice(0, 12),
    [query, themes, summaries, snapshot, includeBiotech]
  );

  const themeHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return summaries.slice(0, 8);
    return summaries
      .filter((s) => {
        const enMatch = s.name.toLowerCase().includes(q);
        const zhName = (THEME_NAMES_ZH[s.id] ?? "").toLowerCase();
        return enMatch || zhName.includes(q);
      })
      .slice(0, 6);
  }, [query, summaries]);

  if (!open) return null;

  function pickThemeValue(t: { median1D: number | null; median1W: number | null; median1M: number | null }) {
    if (timeframe === "1D") return t.median1D;
    if (timeframe === "1W") return t.median1W;
    return t.median1M;
  }

  function pickStockValue(s: { change1D: number | null; change1W: number | null; change1M: number | null }) {
    if (timeframe === "1D") return s.change1D;
    if (timeframe === "1W") return s.change1W;
    return s.change1M;
  }

  function handleKeySubmit(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    if (tickerHits.length > 0 && tickerHits[0].themes.length > 0) {
      onJumpToTheme(tickerHits[0].themes[0].id, tickerHits[0].ticker);
      onClose();
      return;
    }
    if (themeHits.length > 0) {
      onJumpToTheme(themeHits[0].id);
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] overflow-hidden rounded-xl border border-white/[0.11] bg-[#101218] shadow-2xl"
      >
        <div className="flex items-center border-b border-white/[0.06] px-4 py-3.5">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeySubmit}
            placeholder={copy.searchPlaceholder}
            className="w-full bg-transparent text-[15px] text-[#eef1f7] placeholder-[#5b6375] focus:outline-none"
          />
          <span className="ml-3 shrink-0 font-mono text-[11px] text-[#5b6375]">ESC</span>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {query.trim().length > 0 && tickerHits.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#5b6375]">
                {copy.stocksGroup}
              </div>
              <div className="space-y-1">
                {tickerHits.map((hit) => {
                  const stockVal = pickStockValue(hit);
                  return (
                    <div
                      key={hit.ticker}
                      className="rounded-lg px-2.5 py-2 transition-colors duration-150 hover:bg-[#171b25]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-mono text-[13px] font-semibold text-[#eef1f7]">
                            {hit.ticker}
                          </span>
                          <span className="ml-2 truncate text-[12px] text-[#8c95a8]">
                            {hit.company}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] tabular-nums">
                          <span className="text-[#8c95a8]">{formatPrice(hit.price)}</span>
                          <span
                            className={cn(
                              stockVal !== null && stockVal > 0 && "text-[#22c58b]",
                              stockVal !== null && stockVal < 0 && "text-[#f05a68]",
                              (stockVal === null || stockVal === 0) && "text-[#8c95a8]"
                            )}
                          >
                            {formatPct(stockVal)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {hit.themes.map((t) => {
                          const tv = pickThemeValue(t);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                onJumpToTheme(t.id, hit.ticker);
                                onClose();
                              }}
                              className="flex items-center gap-2 rounded-md border border-white/[0.08] bg-[#151821] px-2.5 py-1 text-[12px] text-[#c5ccda] transition-colors duration-150 hover:border-white/[0.18] hover:text-[#eef1f7]"
                            >
                              <span>{getThemeDisplayName(t.id, t.name, locale)}</span>
                              {t.weeklyRank !== null && (
                                <span className="font-mono text-[11px] text-[#5b6375] tabular-nums">
                                  #{t.weeklyRank}
                                </span>
                              )}
                              <span
                                className={cn(
                                  "font-mono text-[11px] tabular-nums",
                                  tv !== null && tv > 0 && "text-[#22c58b]",
                                  tv !== null && tv < 0 && "text-[#f05a68]",
                                  (tv === null || tv === 0) && "text-[#8c95a8]"
                                )}
                              >
                                {formatPct(tv)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {themeHits.length > 0 && (
            <div>
              <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#5b6375]">
                {query.trim() ? copy.themesGroup : copy.leadingThemes(timeframe)}
              </div>
              <div className="space-y-0.5">
                {themeHits.map((t) => {
                  const tv = pickThemeValue(t);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onJumpToTheme(t.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors duration-150 hover:bg-[#171b25]"
                    >
                      <span className="text-[13px] font-medium text-[#eef1f7]">
                        {getThemeDisplayName(t.id, t.name, locale)}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[12px] tabular-nums",
                          tv !== null && tv > 0 && "text-[#22c58b]",
                          tv !== null && tv < 0 && "text-[#f05a68]",
                          (tv === null || tv === 0) && "text-[#8c95a8]"
                        )}
                      >
                        {formatPct(tv)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {query.trim().length > 0 && tickerHits.length === 0 && themeHits.length === 0 && (
            <div className="py-10 text-center text-[13px] text-[#5b6375]">
              {copy.noSearchResults}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
