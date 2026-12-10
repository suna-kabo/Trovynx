"use client";

import { useMemo, useState } from "react";
import type { ThemeSummary, Timeframe } from "@/lib/types";
import { getThemeTimeframeValue } from "@/lib/market-math";
import { getThemeDisplayName, UI_COPY, type Locale } from "@/lib/i18n";
import { cn, formatDollarVolume, formatPct } from "@/lib/utils";

type SortColumn = "rank" | "name" | "1D" | "1W" | "1M" | "breadth" | "volume";

interface ThemeTableProps {
  themes: ThemeSummary[];
  timeframe: Timeframe;
  locale: Locale;
  selectedThemeId: string | null;
  onSelectTheme: (themeId: string) => void;
}

export function ThemeTable({
  themes,
  timeframe,
  locale,
  selectedThemeId,
  onSelectTheme,
}: ThemeTableProps) {
  const [sortCol, setSortCol] = useState<SortColumn | null>(null);
  const [sortAsc, setSortAsc] = useState(false);

  const copy = UI_COPY[locale];
  const activeCol: SortColumn = sortCol ?? timeframe;

  const sortedThemes = useMemo(() => {
    const list = [...themes];
    list.sort((a, b) => {
      let diff = 0;
      if (activeCol === "rank") {
        const ra = a.weeklyRank ?? Infinity;
        const rb = b.weeklyRank ?? Infinity;
        diff = ra - rb;
        return sortAsc ? diff : -diff;
      }
      if (activeCol === "name") {
        const na = getThemeDisplayName(a.id, a.name, locale);
        const nb = getThemeDisplayName(b.id, b.name, locale);
        diff = na.localeCompare(nb);
        return sortAsc ? diff : -diff;
      }
      if (activeCol === "1D") diff = (a.median1D ?? -Infinity) - (b.median1D ?? -Infinity);
      else if (activeCol === "1W") diff = (a.median1W ?? -Infinity) - (b.median1W ?? -Infinity);
      else if (activeCol === "1M") diff = (a.median1M ?? -Infinity) - (b.median1M ?? -Infinity);
      else if (activeCol === "breadth") diff = (a.breadthPct ?? -Infinity) - (b.breadthPct ?? -Infinity);
      else if (activeCol === "volume") diff = a.totalDollarVolume - b.totalDollarVolume;
      return sortAsc ? diff : -diff;
    });
    return list;
  }, [themes, activeCol, sortAsc, locale]);

  const maxAbsActive = useMemo(() => {
    const vals = themes
      .map((t) => Math.abs(getThemeTimeframeValue(t, timeframe) ?? 0))
      .filter((v) => Number.isFinite(v));
    return Math.max(...vals, 1);
  }, [themes, timeframe]);

  function handleSort(col: SortColumn) {
    if (activeCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(col === "name" || col === "rank");
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-white/[0.06] bg-[#101218]">
      <table className="w-full min-w-[740px] border-collapse text-left">
        <thead>
          <tr className="border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-[0.06em] text-[#5b6375]">
            <th className="w-[84px] py-3 pl-4 pr-2">
              <button
                type="button"
                onClick={() => handleSort("rank")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "rank" && "text-[#eef1f7]")}
              >
                {copy.weeklyRankCol}{activeCol === "rank" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="py-3 pl-2 pr-3">
              <button
                type="button"
                onClick={() => handleSort("name")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "name" && "text-[#eef1f7]")}
              >
                {copy.themeCol}{activeCol === "name" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[108px] px-3 py-3 text-right">
              <button
                type="button"
                onClick={() => handleSort("1D")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "1D" && "text-[#eef1f7]")}
              >
                1D{activeCol === "1D" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[108px] px-3 py-3 text-right">
              <button
                type="button"
                onClick={() => handleSort("1W")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "1W" && "text-[#eef1f7]")}
              >
                1W{activeCol === "1W" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[108px] px-3 py-3 text-right">
              <button
                type="button"
                onClick={() => handleSort("1M")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "1M" && "text-[#eef1f7]")}
              >
                1M{activeCol === "1M" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[136px] px-3 py-3 text-right">
              <button
                type="button"
                onClick={() => handleSort("breadth")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "breadth" && "text-[#eef1f7]")}
              >
                {copy.participationCol}{activeCol === "breadth" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[116px] px-3 py-3 text-right">
              <button
                type="button"
                onClick={() => handleSort("volume")}
                className={cn("uppercase transition-colors duration-150 hover:text-[#eef1f7]", activeCol === "volume" && "text-[#eef1f7]")}
              >
                {copy.dollarVolCol}{activeCol === "volume" ? (sortAsc ? " ↑" : " ↓") : ""}
              </button>
            </th>
            <th className="w-[150px] py-3 pl-3 pr-4 text-right uppercase">{copy.strongestCol}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04] text-[13px]">
          {sortedThemes.map((theme) => {
            const activeVal = getThemeTimeframeValue(theme, timeframe) ?? 0;
            const barWidth = Math.min(100, (Math.abs(activeVal) / maxAbsActive) * 100);
            const isSelected = theme.id === selectedThemeId;

            return (
              <tr
                key={theme.id}
                onClick={() => onSelectTheme(theme.id)}
                className={cn(
                  "cursor-pointer transition-colors duration-150 hover:bg-[#1a1e29]",
                  isSelected && "bg-[#161b29]"
                )}
              >
                <td className="py-3 pl-4 pr-2 font-mono text-[12px] tabular-nums">
                  {theme.weeklyRank !== null ? (
                    <span className="text-[#c5ccda]">
                      {theme.weeklyRank}
                      <span className="text-[#5b6375]">/{theme.totalRankedThemes}</span>
                    </span>
                  ) : (
                    <span className="text-[#5b6375]">—</span>
                  )}
                </td>
                <td className="py-3 pl-2 pr-3 font-medium text-[#eef1f7]">
                  <div className="flex items-center justify-between gap-4">
                    <span>{getThemeDisplayName(theme.id, theme.name, locale)}</span>
                    <div className="hidden h-1 w-20 overflow-hidden rounded-full bg-white/[0.05] sm:block">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: activeVal >= 0 ? "rgba(34, 197, 139, 0.7)" : "rgba(240, 90, 104, 0.7)",
                        }}
                      />
                    </div>
                  </div>
                </td>
                <td
                  className={cn(
                    "px-3 py-3 text-right font-mono tabular-nums",
                    timeframe === "1D" ? "font-semibold" : "opacity-80",
                    theme.median1D !== null && theme.median1D > 0 && "text-[#22c58b]",
                    theme.median1D !== null && theme.median1D < 0 && "text-[#f05a68]",
                    (theme.median1D === null || theme.median1D === 0) && "text-[#8c95a8]"
                  )}
                >
                  {formatPct(theme.median1D)}
                </td>
                <td
                  className={cn(
                    "px-3 py-3 text-right font-mono tabular-nums",
                    timeframe === "1W" ? "font-semibold" : "opacity-80",
                    theme.median1W !== null && theme.median1W > 0 && "text-[#22c58b]",
                    theme.median1W !== null && theme.median1W < 0 && "text-[#f05a68]",
                    (theme.median1W === null || theme.median1W === 0) && "text-[#8c95a8]"
                  )}
                >
                  {formatPct(theme.median1W)}
                </td>
                <td
                  className={cn(
                    "px-3 py-3 text-right font-mono tabular-nums",
                    timeframe === "1M" ? "font-semibold" : "opacity-80",
                    theme.median1M !== null && theme.median1M > 0 && "text-[#22c58b]",
                    theme.median1M !== null && theme.median1M < 0 && "text-[#f05a68]",
                    (theme.median1M === null || theme.median1M === 0) && "text-[#8c95a8]"
                  )}
                >
                  {formatPct(theme.median1M)}
                </td>
                <td className="px-3 py-3 text-right font-mono text-[12px] text-[#8c95a8] tabular-nums">
                  {theme.advancingCount}/{theme.eligibleCount}
                  <span className="ml-1.5 text-[#5b6375]">
                    {theme.breadthPct !== null ? `${Math.round(theme.breadthPct)}%` : "—"}
                  </span>
                </td>
                <td className="px-3 py-3 text-right font-mono text-[12px] text-[#8c95a8] tabular-nums">
                  {formatDollarVolume(theme.totalDollarVolume)}
                </td>
                <td className="py-3 pl-3 pr-4 text-right font-mono text-[12px] tabular-nums">
                  {theme.leader ? (
                    <span className="text-[#c5ccda]">
                      {theme.leader.ticker}{" "}
                      <span
                        className={cn(
                          ((timeframe === "1D"
                            ? theme.leader.change1D
                            : timeframe === "1W"
                              ? theme.leader.change1W
                              : theme.leader.change1M) ?? 0) >= 0
                            ? "text-[#22c58b]"
                            : "text-[#f05a68]"
                        )}
                      >
                        {formatPct(
                          timeframe === "1D"
                            ? theme.leader.change1D
                            : timeframe === "1W"
                              ? theme.leader.change1W
                              : theme.leader.change1M
                        )}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[#5b6375]">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
