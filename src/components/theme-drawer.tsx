"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import type { ThemeSummary, Timeframe } from "@/lib/types";
import { getThemeDisplayName, UI_COPY, type Locale } from "@/lib/i18n";
import { cn, formatDollarVolume, formatPct, formatPrice, tradingViewUrl } from "@/lib/utils";

interface ThemeDrawerProps {
  theme: ThemeSummary | null;
  timeframe: Timeframe;
  locale: Locale;
  highlightedTicker: string | null;
  onClose: () => void;
  onSwitchTheme: (themeId: string, preserveTicker?: string) => void;
}

export function ThemeDrawer({
  theme,
  timeframe,
  locale,
  highlightedTicker,
  onClose,
  onSwitchTheme,
}: ThemeDrawerProps) {
  const highlightedRef = useRef<HTMLTableRowElement | null>(null);
  const copy = UI_COPY[locale];

  useEffect(() => {
    if (!theme) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theme, onClose]);

  useEffect(() => {
    if (highlightedTicker && highlightedRef.current) {
      highlightedRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [theme?.id, highlightedTicker]);

  async function handleCopyWatchlist() {
    if (!theme || theme.members.length === 0) return;
    const symbols = theme.members
      .map((m) => (m.exchange && m.exchange !== "OTC" ? `${m.exchange}:${m.ticker}` : m.ticker))
      .join(",");
    await navigator.clipboard.writeText(symbols);
    toast.success(copy.copiedToast(theme.members.length, getThemeDisplayName(theme.id, theme.name, locale)));
  }

  return (
    <AnimatePresence>
      {theme && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.aside
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[720px] flex-col border-l border-white/[0.08] bg-[#0d0f14] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-[#eef1f7]">
                  {getThemeDisplayName(theme.id, theme.name, locale)}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[12px] tabular-nums">
                  {theme.weeklyRank !== null && (
                    <span className="text-[#c5ccda]">
                      {copy.weeklyRankLabel(theme.weeklyRank, theme.totalRankedThemes)}
                    </span>
                  )}
                  <span className="text-[#8c95a8]">
                    1D{" "}
                    <span
                      className={cn(
                        "font-medium",
                        theme.median1D !== null && theme.median1D > 0 && "text-[#22c58b]",
                        theme.median1D !== null && theme.median1D < 0 && "text-[#f05a68]"
                      )}
                    >
                      {formatPct(theme.median1D)}
                    </span>
                  </span>
                  <span className="text-[#8c95a8]">
                    1W{" "}
                    <span
                      className={cn(
                        "font-medium",
                        theme.median1W !== null && theme.median1W > 0 && "text-[#22c58b]",
                        theme.median1W !== null && theme.median1W < 0 && "text-[#f05a68]"
                      )}
                    >
                      {formatPct(theme.median1W)}
                    </span>
                  </span>
                  <span className="text-[#8c95a8]">
                    1M{" "}
                    <span
                      className={cn(
                        "font-medium",
                        theme.median1M !== null && theme.median1M > 0 && "text-[#22c58b]",
                        theme.median1M !== null && theme.median1M < 0 && "text-[#f05a68]"
                      )}
                    >
                      {formatPct(theme.median1M)}
                    </span>
                  </span>
                  <span className="text-[#5b6375]">
                    {copy.advancingDetail(theme.advancingCount, theme.eligibleCount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyWatchlist}
                  className="rounded-md border border-white/[0.09] bg-[#151821] px-3 py-1.5 text-[12px] font-medium text-[#c5ccda] transition-colors duration-150 hover:border-white/[0.16] hover:text-[#eef1f7]"
                >
                  {copy.copyList}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-white/[0.07] px-2.5 py-1.5 text-[12px] text-[#8c95a8] transition-colors duration-150 hover:border-white/[0.15] hover:text-[#eef1f7]"
                >
                  {copy.close}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {theme.members.length === 0 ? (
                <p className="py-12 text-center text-[13px] text-[#5b6375]">
                  {copy.noMatchingLiquidity}
                </p>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-[0.06em] text-[#5b6375]">
                      <th className="pb-2.5 pr-3">{copy.stockCol}</th>
                      <th className="w-[78px] px-2 pb-2.5 text-right">{copy.priceCol}</th>
                      <th className="w-[78px] px-2 pb-2.5 text-right">1D</th>
                      <th className="w-[78px] px-2 pb-2.5 text-right">1W</th>
                      <th className="w-[78px] px-2 pb-2.5 text-right">1M</th>
                      <th className="w-[82px] px-2 pb-2.5 text-right">{copy.avgDollarVolCol}</th>
                      <th className="w-[68px] pb-2.5 pl-2 pr-3 text-right">{copy.adrCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] text-[13px]">
                    {theme.members.map((member) => {
                      const isHighlighted = member.ticker === highlightedTicker;

                      return (
                        <tr
                          key={member.ticker}
                          ref={isHighlighted ? highlightedRef : null}
                          onClick={() => window.open(tradingViewUrl(member.ticker, member.exchange), "_blank", "noopener,noreferrer")}
                          className={cn(
                            "cursor-pointer transition-colors duration-150 hover:bg-[#171b25]",
                            isHighlighted && "bg-[#161e31]"
                          )}
                        >
                          <td
                            className={cn(
                              "py-3 pr-3",
                              isHighlighted && "border-l-2 border-[#6894ff] pl-3"
                            )}
                          >
                            <div className="font-mono text-[13px] font-semibold text-[#eef1f7]">
                              {member.ticker}
                            </div>
                            <div className="mt-0.5 max-w-[210px] truncate text-[12px] text-[#8c95a8]">
                              {member.company}
                            </div>
                            {member.otherThemes.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-[#5b6375]">
                                <span>{copy.alsoIn}</span>
                                {member.otherThemes.map((other) => (
                                  <button
                                    key={other.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSwitchTheme(other.id, member.ticker);
                                    }}
                                    className="text-left text-[#8c95a8] underline decoration-white/20 underline-offset-2 transition-colors duration-150 hover:text-[#eef1f7]"
                                  >
                                    {getThemeDisplayName(other.id, other.name, locale)}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-3 text-right font-mono text-[12px] text-[#c5ccda] tabular-nums">
                            {formatPrice(member.price)}
                          </td>
                          <td
                            className={cn(
                              "px-2 py-3 text-right font-mono text-[12px] tabular-nums",
                              timeframe === "1D" ? "font-semibold" : "opacity-80",
                              member.change1D !== null && member.change1D > 0 && "text-[#22c58b]",
                              member.change1D !== null && member.change1D < 0 && "text-[#f05a68]",
                              (member.change1D === null || member.change1D === 0) && "text-[#8c95a8]"
                            )}
                          >
                            {formatPct(member.change1D)}
                          </td>
                          <td
                            className={cn(
                              "px-2 py-3 text-right font-mono text-[12px] tabular-nums",
                              timeframe === "1W" ? "font-semibold" : "opacity-80",
                              member.change1W !== null && member.change1W > 0 && "text-[#22c58b]",
                              member.change1W !== null && member.change1W < 0 && "text-[#f05a68]",
                              (member.change1W === null || member.change1W === 0) && "text-[#8c95a8]"
                            )}
                          >
                            {formatPct(member.change1W)}
                          </td>
                          <td
                            className={cn(
                              "px-2 py-3 text-right font-mono text-[12px] tabular-nums",
                              timeframe === "1M" ? "font-semibold" : "opacity-80",
                              member.change1M !== null && member.change1M > 0 && "text-[#22c58b]",
                              member.change1M !== null && member.change1M < 0 && "text-[#f05a68]",
                              (member.change1M === null || member.change1M === 0) && "text-[#8c95a8]"
                            )}
                          >
                            {formatPct(member.change1M)}
                          </td>
                          <td className="px-2 py-3 text-right font-mono text-[12px] text-[#8c95a8] tabular-nums">
                            {formatDollarVolume(member.avgDollarVolume ?? member.dollarVolume)}
                          </td>
                          <td className="py-3 pl-2 pr-3 text-right font-mono text-[12px] text-[#8c95a8] tabular-nums">
                            {member.adrPct !== null ? `${member.adrPct.toFixed(1)}%` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
